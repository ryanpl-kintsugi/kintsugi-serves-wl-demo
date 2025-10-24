import { Meteor } from 'meteor/meteor';
import { Accounts } from 'meteor/accounts-base';
import { Clients, Logs } from '../lib/collections.js';
import { SDK } from '@kintsugi-tax/tax-platform-sdk';
import { SAMPLE_DATA } from '../lib/sampleData.js';

// Import RFCDate using require from the actual file that exists
const rfcDatePath = require.resolve('@kintsugi-tax/tax-platform-sdk/package.json').replace('package.json', 'dist/commonjs/types/rfcdate.js');
const { RFCDate } = require(rfcDatePath);

// Product creation helper function
async function createProductsForOrganization(organizationId, apiKeyToken, useDevelopmentEnvironment, userId) {
  console.log('🚀 createProductsForOrganization called:', organizationId, useDevelopmentEnvironment);
  
  try {
    const baseUrl = useDevelopmentEnvironment 
      ? 'https://dev-api.trykintsugi.com' 
      : 'https://api.trykintsugi.com';

    const currentUser = await Meteor.users.findOneAsync(userId);
    const username = currentUser?.username || 'Unknown User';
    const envType = useDevelopmentEnvironment ? 'Development' : 'Production';
    
    console.log(`📦 Creating ${SAMPLE_DATA.products.length} products for organization ${organizationId}`);
    
    const results = [];
    const errors = [];
    
    // Create each product from sample data
    for (const product of SAMPLE_DATA.products) {
      try {
        const productData = {
          external_id: product.id,
          name: product.name,
          description: product.description,
          status: 'APPROVED',
          product_category: product.category,
          product_subcategory: product.subcategory,
          source: 'OTHER',
          tax_exempt: false
        };
        
        console.log(`📦 Creating product: ${product.name} (${product.id})`);
        console.log(`📋 Source product data - category: "${product.category}", subcategory: "${product.subcategory}"`);
        console.log(`📤 Product API Request JSON:`, JSON.stringify(productData, null, 2));
        console.log(`📡 API URL: ${baseUrl}/v1/products`);
        console.log(`📋 Headers: x-organization-id: ${organizationId}, x-api-key: ${apiKeyToken.substring(0, 10)}...`);
        
        const response = await fetch(`${baseUrl}/v1/products`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-api-key': apiKeyToken,
            'x-organization-id': organizationId
          },
          body: JSON.stringify(productData)
        });

        if (!response.ok) {
          const errorText = await response.text();
          console.error(`❌ Failed to create product ${product.name}:`, response.status, errorText);
          errors.push({ product: product.name, error: `${response.status}: ${errorText}` });
          
          // Log failed product creation
          await createKintsugiApiLog(
            'error',
            `Kintsugi ${envType} Product Creation Failed - ${product.name}`,
            {
              organizationId: organizationId,
              environment: envType,
              apiEndpoint: '/v1/products',
              httpMethod: 'POST',
              apiRequest: productData,
              apiError: `HTTP ${response.status}: ${errorText}`,
              productName: product.name,
              externalId: product.id,
              failedBy: username,
              userId: userId
            },
            userId
          );
          
          continue;
        }

        const result = await response.json();
        console.log(`✅ Product created: ${product.name} -> ID: ${result.id}`);
        results.push({ product: product.name, productId: result.id, externalId: product.id });
        
        // Log successful product creation
        await createKintsugiApiLog(
          'success',
          `Kintsugi ${envType} Product Created - ${product.name}`,
          {
            organizationId: organizationId,
            environment: envType,
            apiEndpoint: '/v1/products',
            httpMethod: 'POST',
            apiRequest: productData,
            apiResponse: result,
            productName: product.name,
            productId: result.id,
            externalId: product.id,
            createdBy: username,
            userId: userId
          },
          userId
        );
        
      } catch (productError) {
        console.error(`❌ Error creating product ${product.name}:`, productError);
        errors.push({ product: product.name, error: productError.message });
      }
    }
    
    // Log the product creation results
    await createLog(
      errors.length === 0 ? 'success' : 'warning',
      `Kintsugi ${envType} products created for organization ${organizationId} by ${username}`,
      {
        organizationId: organizationId,
        environment: envType,
        useDevelopmentEnvironment: useDevelopmentEnvironment,
        productsAttempted: SAMPLE_DATA.products.length,
        productsCreated: results.length,
        productsFailed: errors.length,
        successfulProducts: results,
        failedProducts: errors,
        createdBy: username,
        userId: userId
      },
      userId
    );
    
    console.log(`📦 Product creation complete: ${results.length} created, ${errors.length} failed`);
    
    return { 
      success: true,
      productsCreated: results.length,
      productsFailed: errors.length,
      results: results,
      errors: errors
    };

  } catch (error) {
    console.error('Error creating Kintsugi products:', error);
    
    // Log the error
    const currentUser = await Meteor.users.findOneAsync(userId);
    const username = currentUser?.username || 'Unknown User';
    const envType = useDevelopmentEnvironment ? 'Development' : 'Production';
    
    await createLog(
      'error',
      `Kintsugi ${envType} product creation failed for organization ${organizationId} by ${username}`,
      {
        organizationId: organizationId,
        environment: envType,
        error: error.message,
        failedBy: username,
        userId: userId
      },
      userId
    );
    
    throw new Error(`Failed to create products: ${error.message}`);
  }
}

// Logging helper function
async function createLog(level, message, details = null, userId = null, clientId = null) {
  const logEntry = {
    level: level, // 'info', 'warning', 'error', 'success'
    message: message,
    details: details,
    timestamp: new Date(),
    userId: userId,
    clientId: clientId
  };
  
  try {
    return await Logs.insertAsync(logEntry);
  } catch (error) {
    console.error('Failed to create log entry:', error);
    return null;
  }
}

// Enhanced logging function for Kintsugi API calls with full request/response
async function createKintsugiApiLog(level, message, apiDetails, userId = null, clientId = null) {
  const logEntry = {
    level: level,
    message: message,
    details: {
      ...apiDetails,
      // Ensure JSON data is properly formatted, not escaped
      apiRequest: typeof apiDetails.apiRequest === 'string' 
        ? apiDetails.apiRequest 
        : JSON.stringify(apiDetails.apiRequest, null, 2),
      apiResponse: typeof apiDetails.apiResponse === 'string' 
        ? apiDetails.apiResponse 
        : JSON.stringify(apiDetails.apiResponse, null, 2),
      apiError: apiDetails.apiError ? (
        typeof apiDetails.apiError === 'string' 
          ? apiDetails.apiError 
          : JSON.stringify(apiDetails.apiError, null, 2)
      ) : undefined
    },
    timestamp: new Date(),
    userId: userId,
    clientId: clientId
  };

  try {
    return await Logs.insertAsync(logEntry);
  } catch (error) {
    console.error('Failed to create Kintsugi API log entry:', error);
    return null;
  }
}

// Export logging functions for use in methods
global.createLog = createLog;
global.createKintsugiApiLog = createKintsugiApiLog;

// Server-side methods
Meteor.methods({
  async 'clients.insert'(clientData) {
    // Simple validation - in production you'd want more thorough checks
    if (!this.userId) {
      throw new Meteor.Error('not-authorized');
    }
    
    // Add timestamps manually since we removed SimpleSchema autoValue
    clientData.createdAt = new Date();
    clientData.updatedAt = new Date();
    
    const clientId = await Clients.insertAsync(clientData);
    
    // Log client creation
    const user = await Meteor.users.findOneAsync(this.userId);
    const username = user?.username || 'Unknown User';
    const businessName = clientData.businessLegalEntity || 'Unknown Business';
    
    await createLog(
      'success',
      `Client "${businessName}" created by ${username}`,
      {
        clientId: clientId,
        businessName: businessName,
        dashboardLink: `/client/${clientId}`,
        createdBy: username,
        userId: this.userId,
        clientData: {
          businessFEIN: clientData.businessFEIN,
          stateOfIncorporation: clientData.stateOfIncorporation,
          dateOfIncorporation: clientData.dateOfIncorporation,
          businessStructure: clientData.businessStructure,
          kintsugiConfigurations: clientData.kintsugiConfigurations
        }
      },
      this.userId,
      clientId
    );
    
    return clientId;
  },

  async 'clients.update'(clientId, clientData) {
    if (!this.userId) {
      throw new Meteor.Error('not-authorized');
    }

    // Add updated timestamp
    clientData.updatedAt = new Date();

    return await Clients.updateAsync(clientId, { $set: clientData });
  },

  async 'clients.remove'(clientId) {
    if (!this.userId) {
      throw new Meteor.Error('not-authorized');
    }

    return await Clients.removeAsync(clientId);
  },

  // Kintsugi API Methods
  async 'kintsugi.getFilings'(params) {
    console.log('🚀 kintsugi.getFilings method called with params:', params);
    if (!this.userId) {
      throw new Meteor.Error('not-authorized');
    }

    const { organizationId, apiKey, startDate, endDate, stateCode, countryCode, useDevelopmentEnvironment } = params;

    if (!organizationId || !apiKey) {
      throw new Meteor.Error('missing-config', 'Organization ID and API Key are required');
    }

    try {
      // Determine the server URL based on environment setting
      const serverURL = useDevelopmentEnvironment 
        ? 'https://dev-api.trykintsugi.com' 
        : 'https://api.trykintsugi.com';
      
      // Initialize Kintsugi SDK
      const kintsugi = new SDK({
        apiKey: apiKey,
        organizationId: organizationId,
        serverURL: serverURL
      });

      // Build query parameters
      const queryParams = {};
      if (startDate) queryParams.startDate = startDate;
      if (endDate) queryParams.endDate = endDate;
      if (stateCode) queryParams.stateCode = stateCode;
      if (countryCode) queryParams.countryCode = countryCode;

      // Enhanced API Logging
      console.log('=== KINTSUGI API CALL: getFilings ===');
      console.log('Request Payload:', {
        organizationId,
        apiKey: apiKey.substring(0, 8) + '...', // Mask API key for security
        serverURL: serverURL,
        environment: useDevelopmentEnvironment ? 'development' : 'production',
        queryParams
      });

      // Fetch filings from Kintsugi API
      let response;
      try {
        response = await kintsugi.filings.list(queryParams, {
          headers: {
            'x-api-key': apiKey,
            'x-organization-id': organizationId
          }
        });
      } catch (sdkError) {
        // Handle SDK validation errors by using raw response data
        if ((sdkError.name === 'ZodError' || sdkError.name === 'ResponseValidationError') && sdkError.rawValue) {
          console.log('SDK validation failed, using raw response data');
          response = sdkError.rawValue;
        } else {
          throw sdkError;
        }
      }
      
      console.log('Response Payload:', JSON.stringify(response, null, 2));
      console.log('=== END KINTSUGI API CALL: getFilings ===');
      
      // Transform the data to match our table structure
      const filings = (response.items || response.data)?.map(filing => {
        console.log('Raw filing data:', filing);
        return {
          id: filing.id,
          stateName: filing.state_name || null,
          countryCode: filing.country_code || filing.countryCode || 'Unknown',
          startDate: filing.start_date || filing.periodStart,
          endDate: filing.end_date || filing.periodEnd,
          status: filing.status || 'Unknown',
          liability: filing.total_tax_liability || filing.totalTaxLiability || 0,
          dueDate: filing.due_date || filing.dueDate,
          dateFiled: filing.date_filed || filing.dateFiled || filing.filed_date || null
        };
      }) || [];
      
      console.log('Transformed filings:', filings);

      return {
        success: true,
        data: filings,
        total: response.total || filings.length
      };

    } catch (error) {
      console.error('Kintsugi API Error (filings):', error);
      console.log('Error name:', error.name);
      console.log('Error has rawValue:', !!error.rawValue);
      
      // Check if this is a validation error but we have raw data
      if (error.name === 'ZodError' && error.rawValue) {
        console.log('Using raw response data due to validation error');
        const rawData = error.rawValue;
        
        // Transform the raw data to match our table structure
        const filings = rawData.items?.map(filing => ({
          id: filing.id,
          jurisdiction: filing.state_name || filing.state_code || 'Unknown',
          period: filing.start_date,
          status: filing.status || 'Unknown',
          liability: filing.total_tax_liability || 0
        })) || [];

        return {
          success: true,
          data: filings,
          total: rawData.total || filings.length
        };
      }
      
      throw new Meteor.Error('kintsugi-api-error', `Failed to fetch filings: ${error.message}`);
    }
  },

  async 'kintsugi.getFiling'(params) {
    if (!this.userId) {
      throw new Meteor.Error('not-authorized');
    }

    const { organizationId, apiKey, filingId, useDevelopmentEnvironment } = params;

    if (!organizationId || !apiKey || !filingId) {
      throw new Meteor.Error('missing-params', 'Organization ID, API Key, and Filing ID are required');
    }

    try {
      // Determine the server URL based on environment setting
      const serverURL = useDevelopmentEnvironment 
        ? 'https://dev-api.trykintsugi.com' 
        : 'https://api.trykintsugi.com';
      
      // Initialize Kintsugi SDK
      const kintsugi = new SDK({
        apiKey: apiKey,
        organizationId: organizationId,
        serverURL: serverURL
      });

      // Enhanced API Logging
      console.log('=== KINTSUGI API CALL: getFiling ===');
      console.log('Request Payload:', {
        organizationId,
        apiKey: apiKey.substring(0, 8) + '...', // Mask API key for security
        serverURL: serverURL,
        environment: useDevelopmentEnvironment ? 'development' : 'production',
        filingId
      });

      // Fetch specific filing from Kintsugi API
      const response = await kintsugi.filings.get({
        filingId: filingId
      }, {
        headers: {
          'x-api-key': apiKey,
          'x-organization-id': organizationId
        }
      });
      
      console.log('Response Payload:', JSON.stringify(response, null, 2));
      console.log('=== END KINTSUGI API CALL: getFiling ===');
      
      return {
        success: true,
        data: response
      };

    } catch (error) {
      console.error('Kintsugi API Error (filing):', error);
      throw new Meteor.Error('kintsugi-api-error', `Failed to fetch filing: ${error.message}`);
    }
  },

  async 'kintsugi.getTransactions'(params) {
    console.log('🚀 kintsugi.getTransactions method called with params:', params);
    if (!this.userId) {
      throw new Meteor.Error('not-authorized');
    }

    const { organizationId, apiKey, startDate, endDate, limit = 50, offset = 0, useDevelopmentEnvironment } = params;

    if (!organizationId || !apiKey) {
      throw new Meteor.Error('missing-config', 'Organization ID and API Key are required');
    }

    try {
      // Determine the server URL based on environment setting
      const serverURL = useDevelopmentEnvironment 
        ? 'https://dev-api.trykintsugi.com' 
        : 'https://api.trykintsugi.com';
      
      // Initialize Kintsugi SDK
      const kintsugi = new SDK({
        apiKey: apiKey,
        organizationId: organizationId,
        serverURL: serverURL
      });

      // Build query parameters
      const queryParams = { limit, offset };
      if (startDate) queryParams.startDate = startDate;
      if (endDate) queryParams.endDate = endDate;

      // Enhanced API Logging
      console.log('=== KINTSUGI API CALL: getTransactions ===');
      console.log('Request Payload:', {
        organizationId,
        apiKey: apiKey.substring(0, 8) + '...', // Mask API key for security
        serverURL: serverURL,
        environment: useDevelopmentEnvironment ? 'development' : 'production',
        queryParams
      });

      // Fetch transactions from Kintsugi API
      let response;
      try {
        response = await kintsugi.transactions.get(queryParams, {
          headers: {
            'x-api-key': apiKey,
            'x-organization-id': organizationId
          }
        });
      } catch (sdkError) {
        // Handle SDK validation errors by using raw response data
        if ((sdkError.name === 'ZodError' || sdkError.name === 'ResponseValidationError') && sdkError.rawValue) {
          console.log('SDK validation failed, using raw response data');
          response = sdkError.rawValue;
        } else {
          throw sdkError;
        }
      }
      
      console.log('Response Payload:', JSON.stringify(response, null, 2));
      console.log('=== END KINTSUGI API CALL: getTransactions ===');
      
      // Transform the data to match our table structure
      const transactions = (response.items || response.data)?.map(transaction => {
        // Find SHIP_TO address
        const shipToAddress = transaction.addresses?.find(addr => addr.type === 'SHIP_TO');
        
        return {
          id: transaction.id,
          externalId: transaction.external_id || transaction.externalId || 'N/A',
          jurisdiction: shipToAddress?.state || transaction.state || 'Unknown',
          country: shipToAddress?.country || transaction.country || 'Unknown',
          total: transaction.total_amount || transaction.totalAmount || 0,
          taxAmount: transaction.total_tax_amount || transaction.totalTaxAmount || 0,
          date: transaction.date || transaction.created_at || transaction.createdAt,
          status: transaction.status || 'Unknown'
        };
      }) || [];

      return {
        success: true,
        data: transactions,
        total: response.total || transactions.length
      };

    } catch (error) {
      console.error('Kintsugi API Error (transactions):', error);
      console.log('Error name:', error.name);
      console.log('Error has rawValue:', !!error.rawValue);
      
      // Check if this is a validation error but we have raw data
      if (error.name === 'ZodError' && error.rawValue) {
        console.log('Using raw response data due to validation error');
        const rawData = error.rawValue;
        
        // Transform the raw data to match our table structure
        const transactions = rawData.items?.map(transaction => {
          // Find SHIP_TO address
          const shipToAddress = transaction.addresses?.find(addr => addr.type === 'SHIP_TO');
          
          return {
            id: transaction.id,
            externalId: transaction.external_id || transaction.externalId || 'N/A',
            jurisdiction: shipToAddress?.state || transaction.state || 'Unknown',
            country: shipToAddress?.country || transaction.country || 'Unknown',
            total: transaction.total_amount || transaction.totalAmount || 0,
            taxAmount: transaction.total_tax_amount || transaction.totalTaxAmount || 0,
            date: transaction.date || transaction.created_at || transaction.createdAt,
            status: transaction.status || 'Unknown'
          };
        }) || [];

        return {
          success: true,
          data: transactions,
          total: rawData.total || transactions.length
        };
      }
      
      throw new Meteor.Error('kintsugi-api-error', `Failed to fetch transactions: ${error.message}`);
    }
  },

  async 'kintsugi.getTransaction'(params) {
    if (!this.userId) {
      throw new Meteor.Error('not-authorized');
    }

    const { organizationId, apiKey, transactionId, useDevelopmentEnvironment } = params;

    if (!organizationId || !apiKey || !transactionId) {
      throw new Meteor.Error('missing-params', 'Organization ID, API Key, and Transaction ID are required');
    }

    try {
      // Determine the server URL based on environment setting
      const serverURL = useDevelopmentEnvironment 
        ? 'https://dev-api.trykintsugi.com' 
        : 'https://api.trykintsugi.com';
      
      // Initialize Kintsugi SDK
      const kintsugi = new SDK({
        apiKey: apiKey,
        organizationId: organizationId,
        serverURL: serverURL
      });

      // Enhanced API Logging
      console.log('=== KINTSUGI API CALL: getTransaction ===');
      console.log('Request Payload:', {
        organizationId,
        apiKey: apiKey.substring(0, 8) + '...', // Mask API key for security
        serverURL: serverURL,
        environment: useDevelopmentEnvironment ? 'development' : 'production',
        transactionId
      });

      // Fetch specific transaction from Kintsugi API
      const response = await kintsugi.transactions.getById({
        apiKeyHeader: apiKey,
        customHeader: organizationId
      }, {
        transactionId: transactionId
      });
      
      console.log('Response Payload:', JSON.stringify(response, null, 2));
      console.log('=== END KINTSUGI API CALL: getTransaction ===');
      
      return {
        success: true,
        data: response
      };

    } catch (error) {
      console.error('Kintsugi API Error (transaction):', error);
      throw new Meteor.Error('kintsugi-api-error', `Failed to fetch transaction: ${error.message}`);
    }
  },

  // User Profile Methods
  async 'user.updateProfile'(profileData) {
    if (!this.userId) {
      throw new Meteor.Error('not-authorized');
    }

    // Validate required fields
    if (!profileData.timezone) {
      throw new Meteor.Error('validation-error', 'Timezone is required');
    }

    // Build profile update object
    const profileUpdate = {
      displayName: profileData.displayName,
      timezone: profileData.timezone,
      dateFormat: profileData.dateFormat || 'MM/DD/YYYY',
      currency: profileData.currency || 'USD',
      themePreference: profileData.themePreference || 'auto',
      notifications: {
        filingReminders: !!profileData.notifications?.filingReminders,
        transactionUpdates: !!profileData.notifications?.transactionUpdates,
        systemUpdates: !!profileData.notifications?.systemUpdates,
        emailDigest: !!profileData.notifications?.emailDigest
      },
      kintsugiApiKeys: {
        production: profileData.kintsugiApiKeys?.production || '',
        development: profileData.kintsugiApiKeys?.development || ''
      },
      kintsugiOrgIds: {
        production: profileData.kintsugiOrgIds?.production || '',
        development: profileData.kintsugiOrgIds?.development || ''
      },
      updatedAt: new Date()
    };

    try {
      // Update user profile
      await Meteor.users.updateAsync(this.userId, {
        $set: {
          profile: profileUpdate
        }
      });

      // Update email if provided and different
      if (profileData.email) {
        const user = await Meteor.users.findOneAsync(this.userId);
        const currentEmail = user.emails?.[0]?.address;
        
        if (currentEmail !== profileData.email) {
          await Meteor.users.updateAsync(this.userId, {
            $set: {
              emails: [{ address: profileData.email, verified: false }]
            }
          });
        }
      }

      return { success: true };

    } catch (error) {
      console.error('Error updating user profile:', error);
      throw new Meteor.Error('update-error', 'Failed to update profile');
    }
  },

  // Create Kintsugi Organization
  async 'kintsugi.createOrganization'(businessName, useDevelopmentEnvironment) {
    console.log('🚀 kintsugi.createOrganization called:', businessName, useDevelopmentEnvironment);
    
    if (!this.userId) {
      throw new Meteor.Error('not-authorized', 'You must be logged in');
    }

    try {
      const currentUser = await Meteor.users.findOneAsync(this.userId);
      
      // Use fixed API keys based on environment
      const apiKey = useDevelopmentEnvironment 
        ? 'ac8173395ac153432c69e9e388358dbbbe590b43fd6b1affb47cded6557684a332fe06ee5117d13c0e70000672eed985'
        : '83895fc574650ad91beada25919aa6729bc04964aef5d72626cfbbf357adbcfbde7b008c74118411516d46c9a5be9a5f';
      
      // Get user's parent organization ID from profile settings (required for creating new organizations)
      const parentOrgId = useDevelopmentEnvironment 
        ? currentUser.profile?.kintsugiOrgIds?.development 
        : currentUser.profile?.kintsugiOrgIds?.production;

      if (!parentOrgId) {
        const envType = useDevelopmentEnvironment ? 'Development/Staging' : 'Production';
        throw new Meteor.Error('missing-config', `Missing ${envType} Organization ID in profile settings. Please configure your parent organization ID in Profile Settings.`);
      }

      const baseUrl = useDevelopmentEnvironment 
        ? 'https://dev-api.trykintsugi.com' 
        : 'https://api.trykintsugi.com';
      
      // Retry logic for duplicate organization names
      let attemptCount = 1;
      let currentBusinessName = businessName;
      const maxAttempts = 10; // Prevent infinite loops
      
      while (attemptCount <= maxAttempts) {
        console.log(`🔄 Attempting to create organization: "${currentBusinessName}" (attempt ${attemptCount})`);
        
        const response = await fetch(`${baseUrl}/v1/organizations`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-api-key': apiKey,
            'x-organization-id': parentOrgId
          },
          body: JSON.stringify({
            name: currentBusinessName,
            is_test: true
          })
        });

        if (response.ok) {
          // Success! Organization created
          const orgData = await response.json();
          console.log(`✅ Organization created successfully: "${currentBusinessName}" with ID: ${orgData.id}`);
          
          // Log Kintsugi organization creation
          const username = currentUser?.username || 'Unknown User';
          const envType = useDevelopmentEnvironment ? 'Development' : 'Production';
          
          await createLog(
            'success',
            `Kintsugi ${envType} organization created for "${currentBusinessName}" by ${username}${attemptCount > 1 ? ` (attempt ${attemptCount})` : ''}`,
            {
              organizationId: orgData.id,
              businessName: currentBusinessName,
              originalBusinessName: businessName,
              attemptCount: attemptCount,
              environment: envType,
              useDevelopmentEnvironment: useDevelopmentEnvironment,
              apiResponse: orgData,
              createdBy: username,
              userId: this.userId
            },
            this.userId
          );
          
          return { 
            organizationId: orgData.id,
            finalBusinessName: currentBusinessName
          };
        }
        
        // Check if it's a 409 "name already in use" error
        const errorText = await response.text();
        console.log(`⚠️ Attempt ${attemptCount} failed:`, response.status, errorText);
        
        if (response.status === 409 && errorText.includes('already in use')) {
          // Name conflict - try with incremented number
          attemptCount++;
          if (attemptCount <= maxAttempts) {
            // Extract the base name without any existing TEST prefix numbers
            let baseName = businessName;
            if (baseName.startsWith('TEST')) {
              // Remove any existing TEST prefix with numbers (e.g., "TEST2 Company" -> "Company")
              baseName = baseName.replace(/^TEST\d*\s+/, '');
            }
            currentBusinessName = `TEST${attemptCount} ${baseName}`;
            console.log(`🔄 Name conflict detected. Trying with: "${currentBusinessName}"`);
            continue; // Retry with new name
          } else {
            console.error(`❌ Max attempts (${maxAttempts}) reached for organization creation`);
            throw new Meteor.Error('kintsugi-error', `Failed to create organization after ${maxAttempts} attempts: All variations of the name are already in use`);
          }
        } else {
          // Different error - don't retry
          console.error('❌ Kintsugi org creation failed with non-409 error:', response.status, errorText);
          throw new Meteor.Error('kintsugi-error', `Failed to create organization: ${response.status} ${errorText}`);
        }
      }
      
      // Should never reach here due to maxAttempts check above, but just in case
      throw new Meteor.Error('kintsugi-error', 'Unexpected error in organization creation retry loop');

    } catch (error) {
      console.error('Error creating Kintsugi organization:', error);
      if (error instanceof Meteor.Error) {
        throw error;
      }
      throw new Meteor.Error('org-creation-error', `Failed to create organization: ${error.message}`);
    }
  },

  // Create API Key for Organization
  async 'kintsugi.createApiKey'(organizationId, useDevelopmentEnvironment) {
    console.log('🚀 kintsugi.createApiKey called:', organizationId, useDevelopmentEnvironment);
    
    if (!this.userId) {
      throw new Meteor.Error('not-authorized', 'You must be logged in');
    }

    try {
      // Use fixed API keys based on environment
      const apiKey = useDevelopmentEnvironment 
        ? 'ac8173395ac153432c69e9e388358dbbbe590b43fd6b1affb47cded6557684a332fe06ee5117d13c0e70000672eed985'
        : '83895fc574650ad91beada25919aa6729bc04964aef5d72626cfbbf357adbcfbde7b008c74118411516d46c9a5be9a5f';

      const baseUrl = useDevelopmentEnvironment 
        ? 'https://dev-api.trykintsugi.com' 
        : 'https://api.trykintsugi.com';
      
      const response = await fetch(`${baseUrl}/v1/organizations/api_keys`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': apiKey,
          'x-organization-id': organizationId
        },
        body: JSON.stringify({})
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Kintsugi API key creation failed:', response.status, errorText);
        throw new Meteor.Error('kintsugi-error', `Failed to create API key: ${response.status} ${errorText}`);
      }

      const keyData = await response.json();
      console.log('✅ API key created:', keyData.api_key_id);
      
      // Log Kintsugi API key creation
      const currentUser = await Meteor.users.findOneAsync(this.userId);
      const username = currentUser?.username || 'Unknown User';
      const envType = useDevelopmentEnvironment ? 'Development' : 'Production';
      
      await createLog(
        'success',
        `Kintsugi ${envType} API key created for organization ${organizationId} by ${username}`,
        {
          organizationId: organizationId,
          apiKeyId: keyData.api_key_id,
          environment: envType,
          useDevelopmentEnvironment: useDevelopmentEnvironment,
          apiResponse: {
            api_key_id: keyData.api_key_id,
            // Don't log the actual API key token for security
            api_key_token: '[REDACTED]'
          },
          createdBy: username,
          userId: this.userId
        },
        this.userId
      );
      
      return { 
        apiKeyId: keyData.api_key_id,
        apiKeyToken: keyData.api_key_token
      };

    } catch (error) {
      console.error('Error creating Kintsugi API key:', error);
      if (error instanceof Meteor.Error) {
        throw error;
      }
      throw new Meteor.Error('api-key-creation-error', `Failed to create API key: ${error.message}`);
    }
  },

  // Create Products for Organization
  async 'kintsugi.createProducts'(organizationId, apiKeyToken, useDevelopmentEnvironment) {
    if (!this.userId) {
      throw new Meteor.Error('not-authorized', 'You must be logged in');
    }

    try {
      return await createProductsForOrganization(organizationId, apiKeyToken, useDevelopmentEnvironment, this.userId);
    } catch (error) {
      if (error instanceof Meteor.Error) {
        throw error;
      }
      throw new Meteor.Error('product-creation-error', error.message);
    }
  },

  // Set Business Details for Organization
  async 'kintsugi.setBusinessDetails'(clientData) {
    console.log('🚀 kintsugi.setBusinessDetails called for client:', clientData.businessLegalEntity);
    
    if (!this.userId) {
      throw new Meteor.Error('not-authorized', 'You must be logged in');
    }

    if (!clientData.kintsugiConfigurations?.organizationId || !clientData.kintsugiConfigurations?.apiKey) {
      throw new Meteor.Error('missing-config', 'Missing Kintsugi organization ID or API key');
    }

    try {
      // Determine environment from client configuration
      const useDevelopmentEnvironment = clientData.kintsugiConfigurations.environment === 'development';
      
      const baseUrl = useDevelopmentEnvironment 
        ? 'https://dev-api.trykintsugi.com' 
        : 'https://api.trykintsugi.com';

      // Map client data to API format
      const requestPayload = {
        business_name: clientData.businessLegalEntity,
        entity_type: clientData.businessStructure,
        dba: clientData.businessDBA || '',
        incorporation_state: clientData.stateOfIncorporation,
        incorporation_country: 'US',
        ein: clientData.businessFEIN,
        company_address_1: clientData.businessAddress.street,
        company_address_2: '',
        company_city: clientData.businessAddress.city,
        company_state: clientData.businessAddress.state,
        company_postal_code: clientData.businessAddress.zipCode,
        company_country_code: 'US',
        business_description: clientData.businessActivitiesDescription,
        tax_id: clientData.businessFEIN,
        home_state_registration: clientData.stateBusinessEntityId,
        first_operations_date: clientData.dateOfIncorporation ? new Date(clientData.dateOfIncorporation).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
        auto_register: true,
        auto_file: true
      };

      console.log('📤 Business Details API Request:', JSON.stringify(requestPayload, null, 2));

      const response = await fetch(`${baseUrl}/v1/organization_details/business_details/`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': clientData.kintsugiConfigurations.apiKey,
          'x-organization-id': clientData.kintsugiConfigurations.organizationId
        },
        body: JSON.stringify(requestPayload)
      });

      const responseText = await response.text();
      let responseData;
      try {
        responseData = JSON.parse(responseText);
      } catch (e) {
        responseData = responseText;
      }

      console.log('📥 Business Details API Response:', response.status, responseData);

      // Log the API call
      const currentUser = await Meteor.users.findOneAsync(this.userId);
      const username = currentUser?.username || 'Unknown User';
      const envType = useDevelopmentEnvironment ? 'Development' : 'Production';
      
      if (!response.ok) {
        // Log failure
        await createLog(
          'error',
          `Kintsugi Business Details API call failed for "${clientData.businessLegalEntity}" in ${envType} environment by ${username}`,
          {
            organizationId: clientData.kintsugiConfigurations.organizationId,
            businessName: clientData.businessLegalEntity,
            environment: envType,
            apiEndpoint: '/v1/organization_details/business_details/',
            requestPayload: requestPayload,
            responseStatus: response.status,
            responseData: responseData,
            errorMessage: `HTTP ${response.status}: ${responseText}`,
            calledBy: username,
            userId: this.userId,
            timestamp: new Date()
          },
          this.userId
        );
        
        throw new Meteor.Error('kintsugi-api-error', `Failed to set business details: HTTP ${response.status} - ${responseText}`);
      }

      // Log success
      await createLog(
        'success',
        `Kintsugi Business Details set successfully for "${clientData.businessLegalEntity}" in ${envType} environment by ${username}`,
        {
          organizationId: clientData.kintsugiConfigurations.organizationId,
          businessName: clientData.businessLegalEntity,
          environment: envType,
          apiEndpoint: '/v1/organization_details/business_details/',
          requestPayload: requestPayload,
          responseStatus: response.status,
          responseData: responseData,
          calledBy: username,
          userId: this.userId,
          timestamp: new Date()
        },
        this.userId
      );

      console.log('✅ Business details set successfully');
      return { success: true, response: responseData };

    } catch (error) {
      console.error('Error setting business details:', error);
      if (error instanceof Meteor.Error) {
        throw error;
      }
      throw new Meteor.Error('business-details-error', `Failed to set business details: ${error.message}`);
    }
  },

  // Set Business Address for Organization
  async 'kintsugi.setBusinessAddress'(clientData) {
    console.log('🚀 kintsugi.setBusinessAddress called for client:', clientData.businessLegalEntity);
    
    if (!this.userId) {
      throw new Meteor.Error('not-authorized', 'You must be logged in');
    }

    if (!clientData.kintsugiConfigurations?.organizationId || !clientData.kintsugiConfigurations?.apiKey) {
      throw new Meteor.Error('missing-config', 'Missing Kintsugi organization ID or API key');
    }

    try {
      // Determine environment from client configuration
      const useDevelopmentEnvironment = clientData.kintsugiConfigurations.environment === 'development';
      
      const baseUrl = useDevelopmentEnvironment 
        ? 'https://dev-api.trykintsugi.com' 
        : 'https://api.trykintsugi.com';

      // Map client data to API format
      const requestPayload = {
        business_name: clientData.businessLegalEntity,
        company_address_1: clientData.businessAddress.street,
        company_address_2: '',
        company_city: clientData.businessAddress.city,
        company_state: clientData.businessAddress.state,
        company_postal_code: clientData.businessAddress.zipCode,
        company_country_code: 'US'
      };

      console.log('📤 Business Address API Request:', JSON.stringify(requestPayload, null, 2));

      const response = await fetch(`${baseUrl}/v1/organization_details/business_address/`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': clientData.kintsugiConfigurations.apiKey,
          'x-organization-id': clientData.kintsugiConfigurations.organizationId
        },
        body: JSON.stringify(requestPayload)
      });

      const responseText = await response.text();
      let responseData;
      try {
        responseData = JSON.parse(responseText);
      } catch (e) {
        responseData = responseText;
      }

      console.log('📥 Business Address API Response:', response.status, responseData);

      // Log the API call
      const currentUser = await Meteor.users.findOneAsync(this.userId);
      const username = currentUser?.username || 'Unknown User';
      const envType = useDevelopmentEnvironment ? 'Development' : 'Production';
      
      if (!response.ok) {
        // Log failure
        await createLog(
          'error',
          `Kintsugi Business Address API call failed for "${clientData.businessLegalEntity}" in ${envType} environment by ${username}`,
          {
            organizationId: clientData.kintsugiConfigurations.organizationId,
            businessName: clientData.businessLegalEntity,
            environment: envType,
            apiEndpoint: '/v1/organization_details/business_address/',
            requestPayload: requestPayload,
            responseStatus: response.status,
            responseData: responseData,
            errorMessage: `HTTP ${response.status}: ${responseText}`,
            calledBy: username,
            userId: this.userId,
            timestamp: new Date()
          },
          this.userId
        );
        
        throw new Meteor.Error('kintsugi-api-error', `Failed to set business address: HTTP ${response.status} - ${responseText}`);
      }

      // Log success
      await createLog(
        'success',
        `Kintsugi Business Address set successfully for "${clientData.businessLegalEntity}" in ${envType} environment by ${username}`,
        {
          organizationId: clientData.kintsugiConfigurations.organizationId,
          businessName: clientData.businessLegalEntity,
          environment: envType,
          apiEndpoint: '/v1/organization_details/business_address/',
          requestPayload: requestPayload,
          responseStatus: response.status,
          responseData: responseData,
          calledBy: username,
          userId: this.userId,
          timestamp: new Date()
        },
        this.userId
      );

      console.log('✅ Business address set successfully');
      return { success: true, response: responseData };

    } catch (error) {
      console.error('Error setting business address:', error);
      if (error instanceof Meteor.Error) {
        throw error;
      }
      throw new Meteor.Error('business-address-error', `Failed to set business address: ${error.message}`);
    }
  },

  // Set Business Information for Organization
  async 'kintsugi.setBusinessInformation'(clientData) {
    console.log('🚀 kintsugi.setBusinessInformation called for client:', clientData.businessLegalEntity);
    
    if (!this.userId) {
      throw new Meteor.Error('not-authorized', 'You must be logged in');
    }

    if (!clientData.kintsugiConfigurations?.organizationId || !clientData.kintsugiConfigurations?.apiKey) {
      throw new Meteor.Error('missing-config', 'Missing Kintsugi organization ID or API key');
    }

    try {
      // Determine environment from client configuration
      const useDevelopmentEnvironment = clientData.kintsugiConfigurations.environment === 'development';
      
      const baseUrl = useDevelopmentEnvironment 
        ? 'https://dev-api.trykintsugi.com' 
        : 'https://api.trykintsugi.com';

      // Map client data to API format
      const requestPayload = {
        business_phone: clientData.contactParty.phoneNumber,
        business_email: clientData.contactParty.email,
        business_address_1: clientData.businessAddress.street,
        business_address_2: '',
        business_city: clientData.businessAddress.city,
        business_state: clientData.businessAddress.state,
        business_postal_code: clientData.businessAddress.zipCode,
        business_country_code: 'US',
        business_mailing_address_1: clientData.mailingAddress?.street || clientData.businessAddress.street,
        business_mailing_address_2: '',
        business_mailing_city: clientData.mailingAddress?.city || clientData.businessAddress.city,
        business_mailing_state: clientData.mailingAddress?.state || clientData.businessAddress.state,
        business_mailing_postal_code: clientData.mailingAddress?.zipCode || clientData.businessAddress.zipCode,
        business_mailing_country_code: 'US',
        business_fiscal_year_end: '2025-12-31',
        accounting_model: clientData.accountingMethod === 'cash' ? 'CASH' : 'ACCRUAL'
      };

      console.log('📤 Business Information API Request:', JSON.stringify(requestPayload, null, 2));

      const response = await fetch(`${baseUrl}/v1/organization_details/business_information/`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': clientData.kintsugiConfigurations.apiKey,
          'x-organization-id': clientData.kintsugiConfigurations.organizationId
        },
        body: JSON.stringify(requestPayload)
      });

      const responseText = await response.text();
      let responseData;
      try {
        responseData = JSON.parse(responseText);
      } catch (e) {
        responseData = responseText;
      }

      console.log('📥 Business Information API Response:', response.status, responseData);

      // Log the API call
      const currentUser = await Meteor.users.findOneAsync(this.userId);
      const username = currentUser?.username || 'Unknown User';
      const envType = useDevelopmentEnvironment ? 'Development' : 'Production';
      
      if (!response.ok) {
        // Log failure
        await createLog(
          'error',
          `Kintsugi Business Information API call failed for "${clientData.businessLegalEntity}" in ${envType} environment by ${username}`,
          {
            organizationId: clientData.kintsugiConfigurations.organizationId,
            businessName: clientData.businessLegalEntity,
            environment: envType,
            apiEndpoint: '/v1/organization_details/business_information/',
            requestPayload: requestPayload,
            responseStatus: response.status,
            responseData: responseData,
            errorMessage: `HTTP ${response.status}: ${responseText}`,
            calledBy: username,
            userId: this.userId,
            timestamp: new Date()
          },
          this.userId
        );
        
        throw new Meteor.Error('kintsugi-api-error', `Failed to set business information: HTTP ${response.status} - ${responseText}`);
      }

      // Log success
      await createLog(
        'success',
        `Kintsugi Business Information set successfully for "${clientData.businessLegalEntity}" in ${envType} environment by ${username}`,
        {
          organizationId: clientData.kintsugiConfigurations.organizationId,
          businessName: clientData.businessLegalEntity,
          environment: envType,
          apiEndpoint: '/v1/organization_details/business_information/',
          requestPayload: requestPayload,
          responseStatus: response.status,
          responseData: responseData,
          calledBy: username,
          userId: this.userId,
          timestamp: new Date()
        },
        this.userId
      );

      console.log('✅ Business information set successfully');
      return { success: true, response: responseData };

    } catch (error) {
      console.error('Error setting business information:', error);
      if (error instanceof Meteor.Error) {
        throw error;
      }
      throw new Meteor.Error('business-information-error', `Failed to set business information: ${error.message}`);
    }
  },

  // Set Business Contact Person for Organization
  async 'kintsugi.setBusinessContact'(clientData) {
    console.log('🚀 kintsugi.setBusinessContact called for client:', clientData.businessLegalEntity);
    
    if (!this.userId) {
      throw new Meteor.Error('not-authorized', 'You must be logged in');
    }

    if (!clientData.kintsugiConfigurations?.organizationId || !clientData.kintsugiConfigurations?.apiKey) {
      throw new Meteor.Error('missing-config', 'Missing Kintsugi organization ID or API key');
    }

    try {
      // Determine environment from client configuration
      const useDevelopmentEnvironment = clientData.kintsugiConfigurations.environment === 'development';
      
      const baseUrl = useDevelopmentEnvironment 
        ? 'https://dev-api.trykintsugi.com' 
        : 'https://api.trykintsugi.com';

      // Format date for API
      const formatDateForAPI = (date) => {
        if (!date) return null;
        if (date instanceof Date) {
          return date.toISOString().split('T')[0];
        }
        return new Date(date).toISOString().split('T')[0];
      };

      // Map client data to API format
      const requestPayload = {
        business_contact_name: clientData.contactParty.name,
        business_contact_phone: clientData.contactParty.phoneNumber,
        business_contact_email: clientData.contactParty.email,
        business_contact_dob: formatDateForAPI(clientData.contactParty.dateOfBirth),
        business_contact_title: clientData.contactParty.title,
        business_contact_address_1: clientData.businessAddress.street,
        business_contact_address_2: '',
        business_contact_city: clientData.businessAddress.city,
        business_contact_state: clientData.businessAddress.state,
        business_contact_postal_code: clientData.businessAddress.zipCode,
        business_contact_country_code: 'US',
        business_contact_ssn: clientData.contactParty.ssn,
        business_contact_dl: clientData.contactParty.driverLicenseOrPassport
      };

      console.log('📤 Business Contact API Request:', JSON.stringify(requestPayload, null, 2));

      const response = await fetch(`${baseUrl}/v1/organization_details/business_contact/`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': clientData.kintsugiConfigurations.apiKey,
          'x-organization-id': clientData.kintsugiConfigurations.organizationId
        },
        body: JSON.stringify(requestPayload)
      });

      const responseText = await response.text();
      let responseData;
      try {
        responseData = JSON.parse(responseText);
      } catch (e) {
        responseData = responseText;
      }

      console.log('📥 Business Contact API Response:', response.status, responseData);

      // Log the API call
      const currentUser = await Meteor.users.findOneAsync(this.userId);
      const username = currentUser?.username || 'Unknown User';
      const envType = useDevelopmentEnvironment ? 'Development' : 'Production';
      
      if (!response.ok) {
        // Log failure
        await createLog(
          'error',
          `Kintsugi Business Contact API call failed for "${clientData.businessLegalEntity}" in ${envType} environment by ${username}`,
          {
            organizationId: clientData.kintsugiConfigurations.organizationId,
            businessName: clientData.businessLegalEntity,
            environment: envType,
            apiEndpoint: '/v1/organization_details/business_contact/',
            requestPayload: requestPayload,
            responseStatus: response.status,
            responseData: responseData,
            errorMessage: `HTTP ${response.status}: ${responseText}`,
            calledBy: username,
            userId: this.userId,
            timestamp: new Date()
          },
          this.userId
        );
        
        throw new Meteor.Error('kintsugi-api-error', `Failed to set business contact: HTTP ${response.status} - ${responseText}`);
      }

      // Log success
      await createLog(
        'success',
        `Kintsugi Business Contact set successfully for "${clientData.businessLegalEntity}" in ${envType} environment by ${username}`,
        {
          organizationId: clientData.kintsugiConfigurations.organizationId,
          businessName: clientData.businessLegalEntity,
          environment: envType,
          apiEndpoint: '/v1/organization_details/business_contact/',
          requestPayload: requestPayload,
          responseStatus: response.status,
          responseData: responseData,
          calledBy: username,
          userId: this.userId,
          timestamp: new Date()
        },
        this.userId
      );

      console.log('✅ Business contact set successfully');
      return { success: true, response: responseData };

    } catch (error) {
      console.error('Error setting business contact:', error);
      if (error instanceof Meteor.Error) {
        throw error;
      }
      throw new Meteor.Error('business-contact-error', `Failed to set business contact: ${error.message}`);
    }
  },

  // Set Business Owners for Organization
  async 'kintsugi.setBusinessOwners'(clientData) {
    console.log('🚀 kintsugi.setBusinessOwners called for client:', clientData.businessLegalEntity);
    
    if (!this.userId) {
      throw new Meteor.Error('not-authorized', 'You must be logged in');
    }

    if (!clientData.kintsugiConfigurations?.organizationId || !clientData.kintsugiConfigurations?.apiKey) {
      throw new Meteor.Error('missing-config', 'Missing Kintsugi organization ID or API key');
    }

    try {
      // Determine environment from client configuration
      const useDevelopmentEnvironment = clientData.kintsugiConfigurations.environment === 'development';
      
      const baseUrl = useDevelopmentEnvironment 
        ? 'https://dev-api.trykintsugi.com' 
        : 'https://api.trykintsugi.com';

      // Format date for API
      const formatDateForAPI = (date) => {
        if (!date) return null;
        if (date instanceof Date) {
          return date.toISOString().split('T')[0];
        }
        return new Date(date).toISOString().split('T')[0];
      };

      // Map client data to API format - only business_owner1 is required
      const requestPayload = {
        business_owner1_name: clientData.responsibleParty.name,
        business_owner1_phone: clientData.responsibleParty.phoneNumber,
        business_owner1_email: clientData.responsibleParty.email,
        business_owner1_dob: formatDateForAPI(clientData.responsibleParty.dateOfBirth),
        business_owner1_title: clientData.responsibleParty.title,
        business_owner1_address_1: clientData.responsibleParty.address.street,
        business_owner1_address_2: '',
        business_owner1_city: clientData.responsibleParty.address.city,
        business_owner1_state: clientData.responsibleParty.address.state,
        business_owner1_postal_code: clientData.responsibleParty.address.zipCode,
        business_owner1_country_code: 'US',
        business_owner1_ssn: clientData.responsibleParty.ssn,
        business_owner1_dl: clientData.responsibleParty.driverLicenseOrPassport,
        business_owner1_percent_ownership: '100',
        // Leave out business_owner2 and business_owner3 fields as only owner1 is required
        business_owner2_name: null,
        business_owner2_phone: null,
        business_owner2_email: null,
        business_owner2_dob: null,
        business_owner2_title: null,
        business_owner2_address_1: null,
        business_owner2_address_2: null,
        business_owner2_city: null,
        business_owner2_state: null,
        business_owner2_postal_code: null,
        business_owner2_country_code: null,
        business_owner2_ssn: null,
        business_owner2_dl: null,
        business_owner2_percent_ownership: null,
        business_owner3_name: null,
        business_owner3_phone: null,
        business_owner3_email: null,
        business_owner3_dob: null,
        business_owner3_title: null,
        business_owner3_address_1: null,
        business_owner3_address_2: null,
        business_owner3_city: null,
        business_owner3_state: null,
        business_owner3_postal_code: null,
        business_owner3_country_code: null,
        business_owner3_ssn: null,
        business_owner3_dl: null,
        business_owner3_percent_ownership: null
      };

      console.log('📤 Business Owners API Request:', JSON.stringify(requestPayload, null, 2));

      const response = await fetch(`${baseUrl}/v1/organization_details/business_owners/`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': clientData.kintsugiConfigurations.apiKey,
          'x-organization-id': clientData.kintsugiConfigurations.organizationId
        },
        body: JSON.stringify(requestPayload)
      });

      const responseText = await response.text();
      let responseData;
      try {
        responseData = JSON.parse(responseText);
      } catch (e) {
        responseData = responseText;
      }

      console.log('📥 Business Owners API Response:', response.status, responseData);

      // Log the API call
      const currentUser = await Meteor.users.findOneAsync(this.userId);
      const username = currentUser?.username || 'Unknown User';
      const envType = useDevelopmentEnvironment ? 'Development' : 'Production';
      
      if (!response.ok) {
        // Log failure
        await createLog(
          'error',
          `Kintsugi Business Owners API call failed for "${clientData.businessLegalEntity}" in ${envType} environment by ${username}`,
          {
            organizationId: clientData.kintsugiConfigurations.organizationId,
            businessName: clientData.businessLegalEntity,
            environment: envType,
            apiEndpoint: '/v1/organization_details/business_owners/',
            requestPayload: requestPayload,
            responseStatus: response.status,
            responseData: responseData,
            errorMessage: `HTTP ${response.status}: ${responseText}`,
            calledBy: username,
            userId: this.userId,
            timestamp: new Date()
          },
          this.userId
        );
        
        throw new Meteor.Error('kintsugi-api-error', `Failed to set business owners: HTTP ${response.status} - ${responseText}`);
      }

      // Log success
      await createLog(
        'success',
        `Kintsugi Business Owners set successfully for "${clientData.businessLegalEntity}" in ${envType} environment by ${username}`,
        {
          organizationId: clientData.kintsugiConfigurations.organizationId,
          businessName: clientData.businessLegalEntity,
          environment: envType,
          apiEndpoint: '/v1/organization_details/business_owners/',
          requestPayload: requestPayload,
          responseStatus: response.status,
          responseData: responseData,
          calledBy: username,
          userId: this.userId,
          timestamp: new Date()
        },
        this.userId
      );

      console.log('✅ Business owners set successfully');
      return { success: true, response: responseData };

    } catch (error) {
      console.error('Error setting business owners:', error);
      if (error instanceof Meteor.Error) {
        throw error;
      }
      throw new Meteor.Error('business-owners-error', `Failed to set business owners: ${error.message}`);
    }
  },

  // Set Bank Details for Organization
  async 'kintsugi.setBankDetails'(clientData) {
    console.log('🚀 kintsugi.setBankDetails called for client:', clientData.businessLegalEntity);
    
    if (!this.userId) {
      throw new Meteor.Error('not-authorized');
    }

    if (!clientData.kintsugiConfigurations?.organizationId || !clientData.kintsugiConfigurations?.apiKey) {
      throw new Meteor.Error('missing-config', 'Client must have Kintsugi organization ID and API key');
    }

    try {
      const useDevelopmentEnvironment = clientData.kintsugiConfigurations.environment === 'development';
      const baseUrl = useDevelopmentEnvironment ? 'https://dev-api.trykintsugi.com' : 'https://api.trykintsugi.com';
      const envType = useDevelopmentEnvironment ? 'development' : 'production';

      // Map client data to bank details request format
      const requestPayload = {
        bank_name: clientData.bankAccount.bankName,
        account_number: clientData.bankAccount.accountNumber,
        account_type: clientData.bankAccount.accountType, // CHECKING or SAVINGS
        account_holder_name: clientData.bankAccount.accountHolderName,
        routing_number: clientData.bankAccount.routing
      };

      console.log('📤 Bank Details API Request:', JSON.stringify(requestPayload, null, 2));

      const response = await fetch(`${baseUrl}/v1/bank_details/`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': clientData.kintsugiConfigurations.apiKey,
          'x-organization-id': clientData.kintsugiConfigurations.organizationId
        },
        body: JSON.stringify(requestPayload)
      });

      const responseText = await response.text();
      let responseData;
      try {
        responseData = JSON.parse(responseText);
      } catch (e) {
        responseData = responseText;
      }

      console.log('📥 Bank Details API Response:', response.status, responseData);

      const currentUser = await Meteor.users.findOneAsync(this.userId);
      const username = currentUser?.username || currentUser?.emails?.[0]?.address || 'Unknown';

      if (response.ok) {
        // Log successful bank details setting
        await createLog(
          'success',
          `Kintsugi Bank Details set successfully for "${clientData.businessLegalEntity}" in ${envType} environment by ${username}`,
          {
            organizationId: clientData.kintsugiConfigurations.organizationId,
            businessName: clientData.businessLegalEntity,
            environment: envType,
            apiEndpoint: '/v1/bank_details/',
            requestPayload: requestPayload,
            responseStatus: response.status,
            responseData: responseData,
            calledBy: username,
            userId: this.userId
          },
          this.userId
        );

        console.log('✅ Bank details set successfully');
        return { success: true, response: responseData };
      } else {
        // Log failed bank details setting
        await createLog(
          'error',
          `Failed to set Kintsugi Bank Details for "${clientData.businessLegalEntity}" in ${envType} environment by ${username}: HTTP ${response.status}`,
          {
            organizationId: clientData.kintsugiConfigurations.organizationId,
            businessName: clientData.businessLegalEntity,
            environment: envType,
            apiEndpoint: '/v1/bank_details/',
            requestPayload: requestPayload,
            responseStatus: response.status,
            responseData: responseData,
            calledBy: username,
            userId: this.userId
          },
          this.userId
        );

        throw new Meteor.Error('kintsugi-api-error', `Failed to set bank details: HTTP ${response.status} - ${responseText}`);
      }

    } catch (error) {
      console.error('Error setting bank details:', error);
      if (error instanceof Meteor.Error) {
        throw error;
      }
      throw new Meteor.Error('bank-details-error', `Failed to set bank details: ${error.message}`);
    }
  },

  // Create Physical Nexus for Organization
  async 'kintsugi.createPhysicalNexus'(clientData) {
    console.log('🚀 kintsugi.createPhysicalNexus called for client:', clientData.businessLegalEntity);
    
    if (!this.userId) {
      throw new Meteor.Error('not-authorized');
    }

    if (!clientData.kintsugiConfigurations?.organizationId || !clientData.kintsugiConfigurations?.apiKey) {
      throw new Meteor.Error('missing-config', 'Client must have Kintsugi organization ID and API key');
    }

    // Debug: Log the credentials being used
    console.log('🔍 DEBUG - Using Kintsugi credentials:');
    console.log('  Organization ID:', clientData.kintsugiConfigurations.organizationId);
    console.log('  API Key (first 20 chars):', clientData.kintsugiConfigurations.apiKey.substring(0, 20) + '...');
    console.log('  Environment:', clientData.kintsugiConfigurations.environment);

    try {
      const useDevelopmentEnvironment = clientData.kintsugiConfigurations.environment === 'development';
      const baseUrl = useDevelopmentEnvironment ? 'https://dev-api.trykintsugi.com' : 'https://api.trykintsugi.com';
      const envType = useDevelopmentEnvironment ? 'development' : 'production';

      // Initialize Kintsugi SDK with correct format and environment URL
      const kintsugi = new SDK({
        apiKey: clientData.kintsugiConfigurations.apiKey,
        organizationId: clientData.kintsugiConfigurations.organizationId,
        serverURL: baseUrl
      });

      // Generate external ID
      const externalId = 'ext_' + Math.random().toString(36).substring(2, 10).padEnd(8, '0');

      // Create physical nexus data
      const nexusData = {
        countryCode: 'US', // From business address country
        stateCode: clientData.businessAddress.state,
        startDate: new RFCDate((() => {
          // Ensure startDate is from 2024 or later, always on the 1st of the month
          const incorporationDate = new Date(clientData.dateOfIncorporation);
          const min2024Date = new Date(2024, 0, 1); // January 1, 2024
          const effectiveDate = incorporationDate > min2024Date ? incorporationDate : min2024Date;
          // Set to 1st of the month
          effectiveDate.setDate(1);
          return effectiveDate.toISOString().split('T')[0];
        })()), // Use official RFCDate from SDK
        endDate: undefined, // Use undefined instead of null for optional fields
        category: 'PHYSICAL_BUSINESS_LOCATION',
        externalId: externalId
      };

      console.log('📤 Physical Nexus API Request:', JSON.stringify(nexusData, null, 2));

      // Create physical nexus using SDK
      let response;
      try {
        response = await kintsugi.nexus.createPhysical(nexusData, {
          headers: {
            'x-api-key': clientData.kintsugiConfigurations.apiKey,
            'x-organization-id': clientData.kintsugiConfigurations.organizationId
          }
        });
        console.log('✅ Physical nexus created successfully:', response);
      } catch (sdkError) {
        // Handle SDK validation errors by using raw response data
        if ((sdkError.name === 'ZodError' || sdkError.name === 'ResponseValidationError') && sdkError.rawValue) {
          console.log('SDK validation failed, using raw response data');
          response = sdkError.rawValue;
        } else {
          console.error('❌ Physical nexus creation failed:', sdkError);
          throw sdkError;
        }
      }

      console.log('📥 Physical Nexus API Response:', JSON.stringify(response, null, 2));

      const currentUser = await Meteor.users.findOneAsync(this.userId);
      const username = currentUser?.username || currentUser?.emails?.[0]?.address || 'Unknown';

      // Log successful physical nexus creation
      await createLog(
        'success',
        `Kintsugi Physical Nexus created successfully for "${clientData.businessLegalEntity}" in ${envType} environment by ${username}`,
        {
          organizationId: clientData.kintsugiConfigurations.organizationId,
          businessName: clientData.businessLegalEntity,
          environment: envType,
          apiEndpoint: '/v1/nexus',
          requestPayload: nexusData,
          responseData: response,
          calledBy: username,
          userId: this.userId
        },
        this.userId
      );

      console.log('✅ Physical nexus created successfully');
      return { success: true, response: response };

    } catch (error) {
      console.error('Error creating physical nexus:', error);
      
      const currentUser = await Meteor.users.findOneAsync(this.userId);
      const username = currentUser?.username || currentUser?.emails?.[0]?.address || 'Unknown';
      const envType = clientData.kintsugiConfigurations.environment === 'development' ? 'development' : 'production';

      // Log failed physical nexus creation
      await createLog(
        'error',
        `Failed to create Kintsugi Physical Nexus for "${clientData.businessLegalEntity}" in ${envType} environment by ${username}: ${error.message}`,
        {
          organizationId: clientData.kintsugiConfigurations.organizationId,
          businessName: clientData.businessLegalEntity,
          environment: envType,
          apiEndpoint: '/v1/nexus',
          error: error.message,
          calledBy: username,
          userId: this.userId
        },
        this.userId
      );

      if (error instanceof Meteor.Error) {
        throw error;
      }
      throw new Meteor.Error('physical-nexus-error', `Failed to create physical nexus: ${error.message}`);
    }
  },

  // Create Economic Nexus Registrations for Organization
  async 'kintsugi.createEconomicNexusRegistrations'(clientData) {
    console.log('🚀 kintsugi.createEconomicNexusRegistrations called for client:', clientData.businessLegalEntity);
    
    // Log full client data for debugging
    console.log('📤 Full Client Data for Economic Nexus Registrations:', JSON.stringify(clientData, null, 2));
    
    if (!this.userId) {
      throw new Meteor.Error('not-authorized');
    }

    if (!clientData.kintsugiConfigurations?.organizationId || !clientData.kintsugiConfigurations?.apiKey) {
      throw new Meteor.Error('missing-config', 'Client must have Kintsugi organization ID and API key');
    }

    try {
      const useDevelopmentEnvironment = clientData.kintsugiConfigurations.environment === 'development';
      const baseUrl = useDevelopmentEnvironment ? 'https://dev-api.trykintsugi.com' : 'https://api.trykintsugi.com';
      const envType = useDevelopmentEnvironment ? 'development' : 'production';

      // Initialize Kintsugi SDK
      const kintsugi = new SDK({
        apiKey: clientData.kintsugiConfigurations.apiKey,
        organizationId: clientData.kintsugiConfigurations.organizationId,
        serverURL: baseUrl
      });

      // Define all US states with sales tax (47 states, excluding DE, MT, NH, OR)
      const salesTaxStates = [
        { code: 'AL', name: 'Alabama' },
        { code: 'AK', name: 'Alaska' },
        { code: 'AZ', name: 'Arizona' },
        { code: 'AR', name: 'Arkansas' },
        { code: 'CA', name: 'California' },
        { code: 'CO', name: 'Colorado' },
        { code: 'CT', name: 'Connecticut' },
        { code: 'DC', name: 'District of Columbia' },
        { code: 'FL', name: 'Florida' },
        { code: 'GA', name: 'Georgia' },
        { code: 'HI', name: 'Hawaii' },
        { code: 'ID', name: 'Idaho' },
        { code: 'IL', name: 'Illinois' },
        { code: 'IN', name: 'Indiana' },
        { code: 'IA', name: 'Iowa' },
        { code: 'KS', name: 'Kansas' },
        { code: 'KY', name: 'Kentucky' },
        { code: 'LA', name: 'Louisiana' },
        { code: 'ME', name: 'Maine' },
        { code: 'MD', name: 'Maryland' },
        { code: 'MA', name: 'Massachusetts' },
        { code: 'MI', name: 'Michigan' },
        { code: 'MN', name: 'Minnesota' },
        { code: 'MS', name: 'Mississippi' },
        { code: 'MO', name: 'Missouri' },
        { code: 'NE', name: 'Nebraska' },
        { code: 'NV', name: 'Nevada' },
        { code: 'NJ', name: 'New Jersey' },
        { code: 'NM', name: 'New Mexico' },
        { code: 'NY', name: 'New York' },
        { code: 'NC', name: 'North Carolina' },
        { code: 'ND', name: 'North Dakota' },
        { code: 'OH', name: 'Ohio' },
        { code: 'OK', name: 'Oklahoma' },
        { code: 'PA', name: 'Pennsylvania' },
        { code: 'RI', name: 'Rhode Island' },
        { code: 'SC', name: 'South Carolina' },
        { code: 'SD', name: 'South Dakota' },
        { code: 'TN', name: 'Tennessee' },
        { code: 'TX', name: 'Texas' },
        { code: 'UT', name: 'Utah' },
        { code: 'VT', name: 'Vermont' },
        { code: 'VA', name: 'Virginia' },
        { code: 'WA', name: 'Washington' },
        { code: 'WV', name: 'West Virginia' },
        { code: 'WI', name: 'Wisconsin' },
        { code: 'WY', name: 'Wyoming' }
      ];

      // Always include home state first
      console.log('🔍 Home State Lookup:', {
        businessAddressState: clientData.businessAddress.state,
        businessAddressStateType: typeof clientData.businessAddress.state,
        availableStates: salesTaxStates.map(s => s.code),
        fullBusinessAddress: clientData.businessAddress
      });
      
      const homeState = salesTaxStates.find(state => state.code === clientData.businessAddress.state);
      let statesToCreateRegistrationsFor = [];
      
      if (!homeState) {
        // Home state doesn't have sales tax (like OR, DE, MT, NH) - skip registration creation for home state
        console.log(`⚠️ Home state ${clientData.businessAddress.state} does not have sales tax - skipping registration creation for home state`);
        
        const currentUser = await Meteor.users.findOneAsync(this.userId);
        const username = currentUser?.username || currentUser?.emails?.[0]?.address || 'Unknown';
        
        await createLog(
          'info',
          `Skipping registration for home state ${clientData.businessAddress.state} - no sales tax required`,
          {
            organizationId: clientData.kintsugiConfigurations.organizationId,
            businessName: clientData.businessLegalEntity,
            homeStateCode: clientData.businessAddress.state,
            environment: envType,
            reason: 'Home state does not have sales tax',
            calledBy: 'kintsugi',
            userId: this.userId
          },
          this.userId,
          null
        );
      } else {
        // Home state has sales tax - include it first
        statesToCreateRegistrationsFor.push(homeState);
      }

      // Add additional states based on economicNexusStates count
      const additionalStatesNeeded = Math.max(0, Math.min(46, parseInt(clientData.kintsugiConfigurations.economicNexusStates) || 0));
      
      if (additionalStatesNeeded > 0) {
        // Filter out home state (if it has sales tax) and randomly select additional states
        const availableStates = homeState 
          ? salesTaxStates.filter(state => state.code !== homeState.code)
          : salesTaxStates; // If home state has no sales tax, all states are available
        
        // Shuffle and take the needed number of states
        for (let i = availableStates.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [availableStates[i], availableStates[j]] = [availableStates[j], availableStates[i]];
        }
        
        statesToCreateRegistrationsFor.push(...availableStates.slice(0, additionalStatesNeeded));
      }

      console.log(`Creating registrations for ${statesToCreateRegistrationsFor.length} states:`, statesToCreateRegistrationsFor.map(s => s.code));

      const currentUser = await Meteor.users.findOneAsync(this.userId);
      const username = currentUser?.username || currentUser?.emails?.[0]?.address || 'Unknown';

      const results = [];
      let homeStateRegistrationDate = null;
      
      // Create registration for each selected state
      for (let i = 0; i < statesToCreateRegistrationsFor.length; i++) {
        const state = statesToCreateRegistrationsFor[i];
        const isHomeState = homeState && state.code === homeState.code;
        
        try {
          let registrationDate;
          
          if (isHomeState) {
            // For home state, use earliest date from 2024 or incorporation date (whichever is later)
            const incorporationDate = new Date(clientData.dateOfIncorporation);
            const minDate = new Date(2024, 0, 1); // January 1, 2024
            const currentDate = new Date();
            const currentMonth = currentDate.getMonth();
            const currentYear = currentDate.getFullYear();
            
            // Determine the earliest allowed date (2024 or incorporation, whichever is later)
            const earliestDate = incorporationDate > minDate ? incorporationDate : minDate;
            
            // Generate a random month from the earliest date up to (but not including) current month
            const earliestYear = earliestDate.getFullYear();
            const earliestMonth = earliestDate.getMonth();
            
            // Calculate available months (excluding current month)
            let availableMonths = [];
            for (let year = earliestYear; year <= currentYear; year++) {
              const startMonth = (year === earliestYear) ? earliestMonth : 0;
              const endMonth = (year === currentYear) ? currentMonth - 1 : 11; // Exclude current month
              
              for (let month = startMonth; month <= endMonth; month++) {
                availableMonths.push({ year, month });
              }
            }
            
            // If no available months (edge case), use January 2024
            if (availableMonths.length === 0) {
              registrationDate = new Date(2024, 0, 1);
            } else {
              // Pick a random month from available options
              const randomChoice = availableMonths[Math.floor(Math.random() * availableMonths.length)];
              registrationDate = new Date(randomChoice.year, randomChoice.month, 1);
            }
            
            homeStateRegistrationDate = registrationDate;
            console.log(`🏠 Home state ${state.code} registration date set to: ${registrationDate.toISOString().split('T')[0]} (min: 2024-01-01, excluding current month)`);
          } else {
            // For non-home states, ensure registration date is on or after home state registration but from 2024+
            const incorporationDate = new Date(clientData.dateOfIncorporation);
            const min2024Date = new Date(2024, 0, 1); // January 1, 2024
            const currentDate = new Date();
            const currentMonth = currentDate.getMonth();
            const currentYear = currentDate.getFullYear();
            
            // Use the latest of: home state registration date, incorporation date, or 2024-01-01
            let minDate = homeStateRegistrationDate || incorporationDate;
            if (minDate < min2024Date) {
              minDate = min2024Date;
            }
            
            // Calculate available months (excluding current month)
            let availableMonths = [];
            const minYear = minDate.getFullYear();
            const minMonth = minDate.getMonth();
            
            for (let year = minYear; year <= currentYear; year++) {
              const startMonth = (year === minYear) ? minMonth : 0;
              const endMonth = (year === currentYear) ? currentMonth - 1 : 11; // Exclude current month
              
              for (let month = startMonth; month <= endMonth; month++) {
                availableMonths.push({ year, month });
              }
            }
            
            // If no available months, use the minimum date
            if (availableMonths.length === 0) {
              registrationDate = new Date(minDate);
              registrationDate.setDate(1); // Ensure it's the 1st of the month
            } else {
              // Pick a random month from available options
              const randomChoice = availableMonths[Math.floor(Math.random() * availableMonths.length)];
              registrationDate = new Date(randomChoice.year, randomChoice.month, 1);
            }
            
            console.log(`🌎 Additional state ${state.code} registration date set to: ${registrationDate.toISOString().split('T')[0]} (after home state: ${homeStateRegistrationDate ? homeStateRegistrationDate.toISOString().split('T')[0] : 'N/A'}, min: 2024-01-01)`);
          }
          
          // Generate random sales tax ID
          const randomChars = Math.random().toString(36).substring(2, Math.floor(Math.random() * 7) + 6);
          const salesTaxId = `ST-${randomChars.substring(0, Math.floor(randomChars.length / 2))}-${randomChars.substring(Math.floor(randomChars.length / 2))}`;
          
          // Create registration data (SDK expects camelCase field names)
          const registrationData = {
            registrationImportType: 'REGULAR',
            registrationDate: registrationDate.toISOString().split('T')[0],
            registrationEmail: clientData.contactParty.email,
            autoRegistered: false,
            registrationsRegime: 'STANDARD',
            changeRegimeStatus: 'REQUESTED',
            countryCode: 'US',
            stateCode: state.code,
            stateName: state.name,
            filingFrequency: 'MONTHLY',
            filingDays: 15, // SDK expects number, not string
            username: `${clientData.businessLegalEntity.toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_]/g, '')}-${state.code.toLowerCase()}`,
            comment: '', // SDK expects string, not null
            createFilingsFrom: new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0],
            initialSync: false,
            amountFees: 0.00,
            vda: false,
            imported: false,
            salesTaxId: salesTaxId,
            sstImport: false,
            passwordPlainText: 'secret',
            passwordMetadataPlainText: 'secret-meta'
          };

          console.log(`📤 Registration API Request for ${state.code}:`, JSON.stringify(registrationData, null, 2));

          // Create registration using SDK
          let response;
          try {
            response = await kintsugi.registrations.create(registrationData, {
              headers: {
                'x-api-key': clientData.kintsugiConfigurations.apiKey,
                'x-organization-id': clientData.kintsugiConfigurations.organizationId
              }
            });
          } catch (sdkError) {
            // Handle SDK validation errors by using raw response data
            if ((sdkError.name === 'ZodError' || sdkError.name === 'ResponseValidationError') && sdkError.rawValue) {
              console.log('SDK validation failed, using raw response data');
              response = sdkError.rawValue;
            } else {
              // Log full error details for actual API failures
              console.error(`❌ Registration API call failed for ${state.code}:`, sdkError);
              
              await createLog(
                'error',
                `Failed to create Kintsugi Economic Nexus Registration for "${clientData.businessLegalEntity}" in ${state.name} (${state.code}) - ${envType} environment by ${username}`,
                {
                  organizationId: clientData.kintsugiConfigurations.organizationId,
                  businessName: clientData.businessLegalEntity,
                  stateCode: state.code,
                  stateName: state.name,
                  environment: envType,
                  apiEndpoint: '/v1/registrations',
                  error: sdkError.message || 'Unknown error',
                  errorDetails: {
                    name: sdkError.name,
                    statusCode: sdkError.statusCode,
                    body: sdkError.body,
                    headers: sdkError.headers,
                    cause: sdkError.cause
                  },
                  fullRequestPayload: registrationData,
                  fullErrorResponse: sdkError.rawValue || sdkError,
                  calledBy: username,
                  userId: this.userId
                },
                this.userId
              );
              
              throw sdkError;
            }
          }

          console.log(`📥 Registration API Response for ${state.code}:`, JSON.stringify(response, null, 2));

          // Log successful registration to historical logs
          await createLog(
            'info',
            `Successfully created Kintsugi Economic Nexus Registration for "${clientData.businessLegalEntity}" in ${state.name} (${state.code}) - ${envType} environment by ${username}`,
            {
              organizationId: clientData.kintsugiConfigurations.organizationId,
              businessName: clientData.businessLegalEntity,
              stateCode: state.code,
              stateName: state.name,
              environment: envType,
              apiEndpoint: '/v1/registrations',
              success: true,
              fullRequestPayload: registrationData,
              fullResponse: response,
              requestHeaders: {
                'x-api-key': clientData.kintsugiConfigurations.apiKey,
                'x-organization-id': clientData.kintsugiConfigurations.organizationId
              },
              calledBy: username,
              userId: this.userId
            },
            this.userId
          );

          // Log successful registration creation
          await createLog(
            'success',
            `Kintsugi Registration created successfully for "${clientData.businessLegalEntity}" in ${state.name} (${state.code}) - ${envType} environment by ${username}`,
            {
              organizationId: clientData.kintsugiConfigurations.organizationId,
              businessName: clientData.businessLegalEntity,
              stateCode: state.code,
              stateName: state.name,
              environment: envType,
              apiEndpoint: '/v1/registrations',
              requestPayload: registrationData,
              responseData: response,
              calledBy: username,
              userId: this.userId
            },
            this.userId
          );

          results.push({ state: state.code, success: true, response });
          console.log(`✅ Registration created successfully for ${state.code}`);
          
        } catch (stateError) {
          console.error(`❌ Error creating registration for ${state.code}:`, stateError);
          
          // Log failed registration creation
          await createLog(
            'error',
            `Failed to create Kintsugi Registration for "${clientData.businessLegalEntity}" in ${state.name} (${state.code}) - ${envType} environment by ${username}: ${stateError.message}`,
            {
              organizationId: clientData.kintsugiConfigurations.organizationId,
              businessName: clientData.businessLegalEntity,
              stateCode: state.code,
              stateName: state.name,
              environment: envType,
              apiEndpoint: '/v1/registrations',
              error: stateError.message,
              calledBy: username,
              userId: this.userId
            },
            this.userId
          );

          results.push({ state: state.code, success: false, error: stateError.message });
          
          // Don't throw error for individual state failures, continue with others
        }
      }

      const successCount = results.filter(r => r.success).length;
      const failCount = results.filter(r => !r.success).length;
      
      console.log(`✅ Economic nexus registrations completed: ${successCount} succeeded, ${failCount} failed`);
      
      // Create products for the organization after nexus registrations are complete
      console.log('🚀 Creating products for organization after nexus registration...');
      const productResult = await createProductsForOrganization(
        clientData.kintsugiConfigurations.organizationId, 
        clientData.kintsugiConfigurations.apiKey, 
        clientData.kintsugiConfigurations.environment === 'development', 
        this.userId
      );
      
      return { 
        success: true, 
        results,
        summary: {
          total: results.length,
          succeeded: successCount,
          failed: failCount
        },
        productCreation: productResult
      };

    } catch (error) {
      console.error('Error creating economic nexus registrations:', error);
      
      const currentUser = await Meteor.users.findOneAsync(this.userId);
      const username = currentUser?.username || currentUser?.emails?.[0]?.address || 'Unknown';
      const envType = clientData.kintsugiConfigurations.environment === 'development' ? 'development' : 'production';

      // Log failed economic nexus creation
      await createLog(
        'error',
        `Failed to create Kintsugi Economic Nexus Registrations for "${clientData.businessLegalEntity}" in ${envType} environment by ${username}: ${error.message}`,
        {
          organizationId: clientData.kintsugiConfigurations.organizationId,
          businessName: clientData.businessLegalEntity,
          environment: envType,
          apiEndpoint: '/v1/registrations',
          error: error.message,
          calledBy: username,
          userId: this.userId
        },
        this.userId
      );

      if (error instanceof Meteor.Error) {
        throw error;
      }
      throw new Meteor.Error('economic-nexus-error', `Failed to create economic nexus registrations: ${error.message}`);
    }
  },

  // Get Client Nexus States (Registrations)
  async 'kintsugi.getClientRegistrations'(clientData, page = 1, pageSize = 10) {
    console.log('🚀 kintsugi.getClientRegistrations called for client:', clientData.businessLegalEntity);
    
    if (!this.userId) {
      throw new Meteor.Error('not-authorized');
    }

    if (!clientData.kintsugiConfigurations?.organizationId || !clientData.kintsugiConfigurations?.apiKey) {
      throw new Meteor.Error('missing-config', 'Client must have Kintsugi organization ID and API key');
    }

    try {
      const useDevelopmentEnvironment = clientData.kintsugiConfigurations.environment === 'development';
      const baseUrl = useDevelopmentEnvironment ? 'https://dev-api.trykintsugi.com' : 'https://api.trykintsugi.com';
      const envType = useDevelopmentEnvironment ? 'development' : 'production';

      // Initialize Kintsugi SDK
      const kintsugi = new SDK({
        apiKey: clientData.kintsugiConfigurations.apiKey,
        organizationId: clientData.kintsugiConfigurations.organizationId,
        serverURL: baseUrl
      });

      console.log(`📤 Registrations API Request - Page ${page}, Size ${pageSize}`);

      // Get registrations using SDK
      let response;
      try {
        response = await kintsugi.registrations.get({
          page: page,
          size: pageSize
        }, {
          headers: {
            'x-api-key': clientData.kintsugiConfigurations.apiKey,
            'x-organization-id': clientData.kintsugiConfigurations.organizationId
          }
        });
      } catch (sdkError) {
        // Handle SDK validation errors by using raw response data
        if ((sdkError.name === 'ZodError' || sdkError.name === 'ResponseValidationError') && sdkError.rawValue) {
          console.log('SDK validation failed, using raw response data');
          response = sdkError.rawValue;
        } else {
          throw sdkError;
        }
      }

      console.log('📥 Registrations API Response:', JSON.stringify(response, null, 2));

      // Filter for US registered states only
      const filteredRegistrations = (response.items || response.data || []).filter(registration => 
        registration.status === 'REGISTERED' && registration.country_code === 'US'
      );

      // Sort to ensure home state is first
      const homeStateCode = clientData.businessAddress.state;
      const sortedRegistrations = filteredRegistrations.sort((a, b) => {
        if (a.state_code === homeStateCode && b.state_code !== homeStateCode) {
          return -1; // Home state first
        }
        if (b.state_code === homeStateCode && a.state_code !== homeStateCode) {
          return 1; // Home state first
        }
        return a.state_code.localeCompare(b.state_code); // Alphabetical for others
      });

      const currentUser = await Meteor.users.findOneAsync(this.userId);
      const username = currentUser?.username || currentUser?.emails?.[0]?.address || 'Unknown';

      // Log successful registrations fetch
      await createLog(
        'info',
        `Kintsugi Registrations fetched successfully for "${clientData.businessLegalEntity}" in ${envType} environment by ${username}`,
        {
          organizationId: clientData.kintsugiConfigurations.organizationId,
          businessName: clientData.businessLegalEntity,
          environment: envType,
          apiEndpoint: '/v1/registrations',
          page: page,
          pageSize: pageSize,
          totalResults: filteredRegistrations.length,
          calledBy: username,
          userId: this.userId
        },
        this.userId
      );

      console.log(`✅ Registrations fetched successfully: ${filteredRegistrations.length} US registered states`);
      return { 
        success: true, 
        registrations: sortedRegistrations,
        pagination: {
          page: page,
          pageSize: pageSize,
          total: filteredRegistrations.length,
          totalPages: Math.ceil(filteredRegistrations.length / pageSize)
        }
      };

    } catch (error) {
      console.error('Error fetching client registrations:', error);
      
      const currentUser = await Meteor.users.findOneAsync(this.userId);
      const username = currentUser?.username || currentUser?.emails?.[0]?.address || 'Unknown';
      const envType = clientData.kintsugiConfigurations.environment === 'development' ? 'development' : 'production';

      // Log failed registrations fetch
      await createLog(
        'error',
        `Failed to fetch Kintsugi Registrations for "${clientData.businessLegalEntity}" in ${envType} environment by ${username}: ${error.message}`,
        {
          organizationId: clientData.kintsugiConfigurations.organizationId,
          businessName: clientData.businessLegalEntity,
          environment: envType,
          apiEndpoint: '/v1/registrations',
          error: error.message,
          calledBy: username,
          userId: this.userId
        },
        this.userId
      );

      if (error instanceof Meteor.Error) {
        throw error;
      }
      throw new Meteor.Error('registrations-fetch-error', `Failed to fetch registrations: ${error.message}`);
    }
  },

  // Log client dashboard visit
  async 'logs.clientVisit'(clientId, businessName) {
    if (!this.userId) {
      return; // Don't throw error for anonymous visits, just don't log
    }

    try {
      const currentUser = await Meteor.users.findOneAsync(this.userId);
      const username = currentUser?.username || 'Unknown User';
      
      await createLog(
        'info',
        `Client dashboard visited: "${businessName}" by ${username}`,
        {
          clientId: clientId,
          businessName: businessName,
          dashboardLink: `/client/${clientId}`,
          visitedBy: username,
          userId: this.userId,
          visitTime: new Date()
        },
        this.userId,
        clientId
      );
    } catch (error) {
      console.error('Error logging client visit:', error);
      // Don't throw error to avoid disrupting user experience
    }
  },

  // Log client dashboard refresh
  async 'logs.clientDashboardRefresh'(clientId, businessName) {
    if (!this.userId) {
      return; // Don't throw error for anonymous refreshes, just don't log
    }

    try {
      const currentUser = await Meteor.users.findOneAsync(this.userId);
      const username = currentUser?.username || 'Unknown User';
      
      await createLog(
        'info',
        `Client dashboard refresh requested: "${businessName}" by ${username}`,
        {
          clientId: clientId,
          businessName: businessName,
          dashboardLink: `/client/${clientId}`,
          refreshedBy: username,
          userId: this.userId,
          refreshTime: new Date()
        },
        this.userId,
        clientId
      );
    } catch (error) {
      console.error('Error logging client dashboard refresh:', error);
      // Don't throw error to avoid disrupting user experience
    }
  },

  // Log Kintsugi API calls during dashboard operations
  async 'logs.kintsugiApiCall'(callDetails) {
    if (!this.userId) {
      return; // Don't throw error for anonymous calls, just don't log
    }

    try {
      const currentUser = await Meteor.users.findOneAsync(this.userId);
      const username = currentUser?.username || 'Unknown User';
      const { client, apiCall, purpose, parameters } = callDetails;
      
      await createLog(
        'info',
        `Kintsugi API call: ${apiCall} - ${purpose} for "${client.businessLegalEntity}" by ${username}`,
        {
          clientId: client._id,
          businessName: client.businessLegalEntity,
          dashboardLink: `/client/${client._id}`,
          apiCall: apiCall,
          purpose: purpose,
          parameters: {
            ...parameters,
            apiKey: parameters.apiKey ? '[REDACTED]' : undefined // Don't log the actual API key
          },
          calledBy: username,
          userId: this.userId,
          callTime: new Date()
        },
        this.userId,
        client._id
      );
    } catch (error) {
      console.error('Error logging Kintsugi API call:', error);
      // Don't throw error to avoid disrupting user experience
    }
  },

  // Calculate Tax for Shopping Cart
  async 'kintsugi.calculateTax'(clientId, transactionEstimate) {
    console.log('🚀 kintsugi.calculateTax called for client:', clientId);
    
    if (!this.userId) {
      throw new Meteor.Error('not-authorized', 'You must be logged in');
    }

    const client = await Clients.findOneAsync(clientId);
    if (!client) {
      throw new Meteor.Error('client-not-found', 'Client not found');
    }

    if (!client.kintsugiConfigurations?.organizationId || !client.kintsugiConfigurations?.apiKey) {
      throw new Meteor.Error('missing-config', 'Missing Kintsugi organization ID or API key');
    }

    try {
      // Determine environment from client configuration
      const useDevelopmentEnvironment = client.kintsugiConfigurations.environment === 'development';
      
      const baseUrl = useDevelopmentEnvironment 
        ? 'https://dev-api.trykintsugi.com' 
        : 'https://api.trykintsugi.com';

      console.log('🔍 Tax Calculation Debug Info:');
      console.log('   Client Environment:', client.kintsugiConfigurations.environment);
      console.log('   Use Development Environment:', useDevelopmentEnvironment);
      console.log('   Base URL:', baseUrl);
      console.log('   Organization ID:', client.kintsugiConfigurations.organizationId);
      console.log('   API Key (first 10 chars):', client.kintsugiConfigurations.apiKey?.substring(0, 10) + '...');

      // Client now sends data in snake_case format, just add business address
      const apiRequest = {
        date: transactionEstimate.date,
        external_id: transactionEstimate.external_id,
        currency: transactionEstimate.currency,
        addresses: [
          // Business address (SHIP_FROM)
          {
            type: 'SHIP_FROM',
            street_1: client.businessAddress.street,
            street_2: client.businessAddress.street2 || '',
            city: client.businessAddress.city,
            state: client.businessAddress.state,
            postal_code: client.businessAddress.zipCode,
            country: 'US'
          },
          // Customer address (SHIP_TO) - from the original request
          ...transactionEstimate.addresses
        ],
        transaction_items: transactionEstimate.transaction_items,
        notes: transactionEstimate.notes,
        shipping_amount: transactionEstimate.shipping_amount
      };

      console.log('📤 Tax Calculation Request (Original):', JSON.stringify(transactionEstimate, null, 2));
      console.log('📤 Tax Calculation Request (API Format):', JSON.stringify(apiRequest, null, 2));

      // Use correct endpoint for tax estimation
      const response = await fetch(`${baseUrl}/v1/tax/estimate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': client.kintsugiConfigurations.apiKey,
          'x-organization-id': client.kintsugiConfigurations.organizationId
        },
        body: JSON.stringify(apiRequest)
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('❌ Tax calculation failed:', response.status, errorText);
        throw new Meteor.Error('tax-calculation-failed', `HTTP ${response.status}: ${errorText}`);
      }

      const result = await response.json();
      console.log('✅ Tax calculation result:', JSON.stringify(result, null, 2));

      // Log the tax calculation with full API details
      const user = await Meteor.users.findOneAsync(this.userId);
      const username = user?.username || 'Unknown User';
      const envType = useDevelopmentEnvironment ? 'Development' : 'Production';
      
      await createKintsugiApiLog(
        'success',
        `Kintsugi ${envType} Tax Calculation API - ${client.businessLegalEntity}`,
        {
          clientId: clientId,
          businessName: client.businessLegalEntity,
          environment: envType,
          apiEndpoint: '/v1/tax/estimate',
          httpMethod: 'POST',
          apiRequest: apiRequest,
          apiResponse: result,
          cartTotal: transactionEstimate.transaction_items.reduce((sum, item) => sum + item.amount, 0),
          taxAmount: result.total_tax_amount_calculated,
          itemCount: transactionEstimate.transaction_items.length,
          calculatedBy: username,
          userId: this.userId
        },
        this.userId,
        clientId
      );

      return result;
    } catch (error) {
      console.error('❌ Tax calculation error:', error);
      
      if (error.isClientSafe) {
        throw error;
      }
      
      // Log the error with API details
      const user = await Meteor.users.findOneAsync(this.userId);
      const username = user?.username || 'Unknown User';
      const useDevelopmentEnvironment = client.kintsugiConfigurations.environment === 'development';
      const envType = useDevelopmentEnvironment ? 'Development' : 'Production';
      
      await createKintsugiApiLog(
        'error',
        `Kintsugi ${envType} Tax Calculation API Failed - ${client.businessLegalEntity}`,
        {
          clientId: clientId,
          businessName: client.businessLegalEntity,
          environment: envType,
          apiEndpoint: '/v1/tax/estimate',
          httpMethod: 'POST',
          apiRequest: transactionEstimate,
          apiError: error.message,
          failedBy: username,
          userId: this.userId
        },
        this.userId,
        clientId
      );
      
      throw new Meteor.Error('tax-calculation-failed', `Tax calculation failed: ${error.message}`);
    }
  },

  // Create Transaction for Shopping Cart
  async 'kintsugi.createTransaction'(clientId, transactionRequest) {
    console.log('🚀 kintsugi.createTransaction called for client:', clientId);
    
    if (!this.userId) {
      throw new Meteor.Error('not-authorized', 'You must be logged in');
    }

    const client = await Clients.findOneAsync(clientId);
    if (!client) {
      throw new Meteor.Error('client-not-found', 'Client not found');
    }

    if (!client.kintsugiConfigurations?.organizationId || !client.kintsugiConfigurations?.apiKey) {
      throw new Meteor.Error('missing-config', 'Missing Kintsugi organization ID or API key');
    }

    try {
      // Determine environment from client configuration
      const useDevelopmentEnvironment = client.kintsugiConfigurations.environment === 'development';
      
      const baseUrl = useDevelopmentEnvironment 
        ? 'https://dev-api.trykintsugi.com' 
        : 'https://api.trykintsugi.com';

      console.log('📤 Transaction Creation Request:', JSON.stringify(transactionRequest, null, 2));

      const response = await fetch(`${baseUrl}/v1/transactions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': client.kintsugiConfigurations.apiKey,
          'x-organization-id': client.kintsugiConfigurations.organizationId
        },
        body: JSON.stringify(transactionRequest)
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('❌ Transaction creation failed:', response.status, errorText);
        throw new Meteor.Error('transaction-creation-failed', `HTTP ${response.status}: ${errorText}`);
      }

      const result = await response.json();
      console.log('✅ Transaction creation result:', JSON.stringify(result, null, 2));

      // Log the transaction creation with full API details
      const user = await Meteor.users.findOneAsync(this.userId);
      const username = user?.username || 'Unknown User';
      const envType = useDevelopmentEnvironment ? 'Development' : 'Production';
      
      await createKintsugiApiLog(
        'success',
        `Kintsugi ${envType} Transaction Submission API - ${client.businessLegalEntity}`,
        {
          clientId: clientId,
          businessName: client.businessLegalEntity,
          environment: envType,
          apiEndpoint: '/v1/transactions',
          httpMethod: 'POST',
          apiRequest: transactionRequest,
          apiResponse: result,
          transactionId: transactionRequest.external_id,
          totalAmount: transactionRequest.total_amount,
          taxAmount: transactionRequest.total_tax_amount_imported,
          itemCount: transactionRequest.transaction_items.length,
          submittedBy: username,
          userId: this.userId,
          kintsugiTransactionId: result.id
        },
        this.userId,
        clientId
      );

      return result;
    } catch (error) {
      console.error('❌ Transaction creation error:', error);
      
      if (error.isClientSafe) {
        throw error;
      }
      
      // Log the error with API details
      const user = await Meteor.users.findOneAsync(this.userId);
      const username = user?.username || 'Unknown User';
      const useDevelopmentEnvironment = client.kintsugiConfigurations.environment === 'development';
      const envType = useDevelopmentEnvironment ? 'Development' : 'Production';
      
      await createKintsugiApiLog(
        'error',
        `Kintsugi ${envType} Transaction Submission API Failed - ${client.businessLegalEntity}`,
        {
          clientId: clientId,
          businessName: client.businessLegalEntity,
          environment: envType,
          apiEndpoint: '/v1/transactions',
          httpMethod: 'POST',
          apiRequest: transactionRequest,
          apiError: error.message,
          transactionId: transactionRequest.external_id,
          failedBy: username,
          userId: this.userId
        },
        this.userId,
        clientId
      );
      
      throw new Meteor.Error('transaction-creation-failed', `Transaction creation failed: ${error.message}`);
    }
  },

  // Approve Filing - PUT /v1/filings/{filing_id}/approve
  async 'kintsugi.approveFiling'(clientId, filingId) {
    console.log('🚀 kintsugi.approveFiling called for client:', clientId, 'filing:', filingId);
    
    if (!this.userId) {
      throw new Meteor.Error('not-authorized', 'You must be logged in to approve filings');
    }

    try {
      const currentUser = await Meteor.users.findOneAsync(this.userId);
      const username = currentUser?.username || 'Unknown User';

      // Get client data
      const client = await Clients.findOneAsync(clientId);
      if (!client) {
        throw new Meteor.Error('client-not-found', 'Client not found');
      }

      // Check if client has Kintsugi configuration
      if (!client.kintsugiConfigurations?.organizationId || !client.kintsugiConfigurations?.apiKey) {
        throw new Meteor.Error('missing-config', 'Client missing Kintsugi configuration');
      }

      const orgId = client.kintsugiConfigurations.organizationId;
      const apiKey = client.kintsugiConfigurations.apiKey;
      const useDevelopmentEnvironment = client.kintsugiConfigurations.environment === 'development';
      const envType = useDevelopmentEnvironment ? 'Development' : 'Production';
      const baseUrl = useDevelopmentEnvironment 
        ? 'https://dev-api.trykintsugi.com'
        : 'https://api.trykintsugi.com';

      console.log(`📤 Making ${envType} Filing Approval request for filing ${filingId}`);
      console.log(`🔑 Using client organization API key for ${envType} environment`);

      const apiRequest = {};
      const url = `${baseUrl}/v1/filings/${filingId}/approve`;
      
      console.log('🔗 Request URL:', url);
      console.log('📋 Request Headers:', {
        'X-API-KEY': `${apiKey.substring(0, 10)}...`,
        'x-organization-id': orgId,
        'Content-Type': 'application/json'
      });

      const response = await fetch(url, {
        method: 'PUT',
        headers: {
          'X-API-KEY': apiKey,
          'x-organization-id': orgId,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(apiRequest)
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error(`❌ Filing approval failed:`, response.status, errorText);
        
        // Log failed approval
        await createKintsugiApiLog(
          'error',
          `Kintsugi ${envType} Filing Approval Failed - Filing ${filingId}`,
          {
            clientId: clientId,
            businessName: client.businessLegalEntity,
            environment: envType,
            filingId: filingId,
            apiEndpoint: `/v1/filings/${filingId}/approve`,
            httpMethod: 'PUT',
            apiRequest: apiRequest,
            apiError: `HTTP ${response.status}: ${errorText}`,
            approvedBy: username,
            userId: this.userId
          },
          this.userId,
          clientId
        );

        throw new Meteor.Error('api-error', `Filing approval failed: ${response.status} ${errorText}`);
      }

      const result = await response.json();
      console.log('✅ Filing approval response:', result);

      // Log successful approval
      await createKintsugiApiLog(
        'success',
        `Kintsugi ${envType} Filing Approved - Filing ${filingId}`,
        {
          clientId: clientId,
          businessName: client.businessLegalEntity,
          environment: envType,
          filingId: filingId,
          apiEndpoint: `/v1/filings/${filingId}/approve`,
          httpMethod: 'PUT',
          apiRequest: apiRequest,
          apiResponse: result,
          approvedBy: username,
          userId: this.userId,
          newStatus: result.status
        },
        this.userId,
        clientId
      );

      return {
        success: true,
        filing: result,
        message: `Filing ${filingId} approved successfully`
      };

    } catch (error) {
      console.error('Error in kintsugi.approveFiling:', error);
      
      if (error instanceof Meteor.Error) {
        throw error;
      }
      
      throw new Meteor.Error('filing-approval-error', `Failed to approve filing: ${error.message}`);
    }
  }
});

// Publications
Meteor.publish('clients', function() {
  if (!this.userId) {
    return this.ready();
  }
  
  return Clients.find({});
});

Meteor.publish('logs', function() {
  if (!this.userId) {
    return this.ready();
  }
  
  // Only publish logs from the last 30 days to avoid performance issues
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  
  return Logs.find({
    timestamp: { $gte: thirtyDaysAgo }
  }, {
    sort: { timestamp: -1 },
    limit: 10000 // Reasonable limit for performance
  });
});

Meteor.startup(async () => {
  // Create default admin user if no users exist
  const userCount = await Meteor.users.find().countAsync();
  if (userCount === 0) {
    const userId = Accounts.createUser({
      username: 'kintsugi',
      password: 'kintsugi'
    });
    
    console.log('Created default admin user: kintsugi/kintsugi');
  }

  // Set up some indexes for better performance
  const clientCount = await Clients.find().countAsync();
  if (clientCount === 0) {
    console.log('Database is empty - ready for client data');
  }
});

// User Login/Logout Logging
Accounts.onLogin(async (attempt) => {
  if (attempt.allowed && attempt.user) {
    const user = attempt.user;
    const username = user.username || user.emails?.[0]?.address || 'Unknown User';
    
    await createLog(
      'info',
      `User "${username}" logged in`,
      {
        userId: user._id,
        username: username,
        loginTime: new Date(),
        loginType: attempt.type || 'password',
        userAgent: attempt.connection?.httpHeaders?.['user-agent'] || 'Unknown',
        clientAddress: attempt.connection?.clientAddress || 'Unknown'
      },
      user._id
    );
  }
});

Accounts.onLogout(async (user) => {
  if (user) {
    const username = user.username || user.emails?.[0]?.address || 'Unknown User';
    
    await createLog(
      'info',
      `User "${username}" logged out`,
      {
        userId: user._id,
        username: username,
        logoutTime: new Date()
      },
      user._id
    );
  }
});
