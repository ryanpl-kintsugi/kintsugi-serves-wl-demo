import { SDK } from "@kintsugi-tax/tax-platform-sdk";

const config = {
  organizationId: 'orgn_wrizAg3GT52H6',
  apiToken: 'ac8173395ac153432c69e9e388358dbbbe590b43fd6b1affb47cded6557684a332fe06ee5117d13c0e70000672eed985',
  baseUrl: 'https://dev-api.trykintsugi.com',
  environment: 'development'
};

const sdk = new SDK({
  serverURL: config.baseUrl,
});

const sampleTransactionEstimate = {
  date: new Date(),
  externalId: 'DEMO_TXN_001',
  currency: 'USD',
  
  addresses: [
    {
      type: 'SHIP_TO',
      street1: '1382 N 6625 W',
      city: 'Cedar City',
      state: 'UT',
      postalCode: '84721',
      country: 'US',
    },
  ],
  
  transactionItems: [
    {
      externalId: 'item_001',
      date: new Date(),
      description: 'Wireless Bluetooth Headphones',
      quantity: 1,
      amount: 129.99,
      productCategory: 'PHYSICAL',
      productSubcategory: 'PHYSICAL_GENERAL',
    },
    {
      externalId: 'item_002',
      date: new Date(),
      description: 'Organic Cotton T-Shirt',
      quantity: 2,
      amount: 49.98,
      productCategory: 'PHYSICAL',
      productSubcategory: 'PHYSICAL_GENERAL',
    },
    {
      externalId: 'item_003',
      date: new Date(),
      description: 'Stainless Steel Water Bottle',
      quantity: 1,
      amount: 34.95,
      productCategory: 'PHYSICAL',
      productSubcategory: 'PHYSICAL_GENERAL',
    },
  ],
  
  notes: 'Demo order for Kintsugi tax calculation',
  shippingAmount: 15.00,
};

async function calculateTax() {
  try {
    console.log('🚀 Starting Kintsugi Tax Calculation');
    console.log('=' .repeat(60));
    
    console.log('📋 Configuration:');
    console.log(`   Organization ID: ${config.organizationId}`);
    console.log(`   Base URL: ${config.baseUrl}`);
    console.log(`   Environment: ${config.environment}`);
    console.log(`   API Token: ${config.apiToken.substring(0, 10)}...${config.apiToken.substring(config.apiToken.length - 10)}`);
    console.log('');

    console.log('💼 Transaction Details:');
    console.log(`   External ID: ${sampleTransactionEstimate.externalId}`);
    console.log(`   Date: ${sampleTransactionEstimate.date.toISOString().split('T')[0]}`);
    console.log(`   Currency: ${sampleTransactionEstimate.currency}`);
    
    const subtotal = sampleTransactionEstimate.transactionItems.reduce((sum, item) => sum + item.amount, 0);
    const totalWithShipping = subtotal + sampleTransactionEstimate.shippingAmount;
    
    console.log(`   Subtotal: $${subtotal.toFixed(2)}`);
    console.log(`   Shipping: $${sampleTransactionEstimate.shippingAmount}`);
    console.log(`   Total: $${totalWithShipping.toFixed(2)}`);
    console.log(`   Items: ${sampleTransactionEstimate.transactionItems.length}`);
    console.log('');

    console.log('📍 Addresses:');
    sampleTransactionEstimate.addresses.forEach(address => {
      console.log(`   ${address.type}:`);
      console.log(`     ${address.street1}`);
      console.log(`     ${address.city}, ${address.state} ${address.postalCode}`);
      console.log(`     ${address.country}`);
      console.log('');
    });

    console.log('📦 Transaction Items (Physical Products):');
    sampleTransactionEstimate.transactionItems.forEach((item, index) => {
      console.log(`   ${index + 1}. ${item.description}`);
      console.log(`      External ID: ${item.externalId}`);
      console.log(`      Quantity: ${item.quantity}`);
      console.log(`      Amount: $${item.amount}`);
      console.log(`      Category: ${item.productCategory}`);
      console.log(`      Subcategory: ${item.productSubcategory}`);
      console.log('');
    });

    console.log('🔍 Calculating tax via Kintsugi SDK...');
    console.log('   Method: sdk.taxEstimation.estimateTax()');
    console.log('   Endpoint: POST /v1/tax/estimate');
    console.log(`   Full URL: ${config.baseUrl}/v1/tax/estimate`);
    console.log(`   Auth: Bearer ${config.apiToken.substring(0, 10)}...`);
    console.log(`   Org ID: ${config.organizationId}`);
    console.log('');

    let totalTaxCalculated = null;

    try {
      const result = await sdk.taxEstimation.estimateTax(
        {
          apiKeyHeader: config.apiToken,
        }, 
        {
          xOrganizationId: config.organizationId,
          transactionEstimateRequest: sampleTransactionEstimate,
        }
      );

      console.log('✅ Tax calculation completed successfully!');
      console.log('📊 Tax Calculation Results:');
      console.log(JSON.stringify(result, null, 2));
      
      if (result && result.data && result.data.total_tax_amount_calculated) {
        totalTaxCalculated = result.data.total_tax_amount_calculated;
      }

    } catch (sdkError) {
      if (sdkError.message.includes('Response validation failed') && sdkError.body) {
        try {
          const responseData = JSON.parse(sdkError.body);
          totalTaxCalculated = responseData.total_tax_amount_calculated;
          
          console.log('✅ Tax calculation extracted successfully!');
          console.log('📋 Tax Calculation Details:');
          console.log(`   Subtotal: $${responseData.total_amount}`);
          console.log(`   Total Tax: $${responseData.total_tax_amount_calculated}`);
          
          if (responseData.transaction_items) {
            console.log('\n📦 Item-Level Tax Breakdown:');
            responseData.transaction_items.forEach((item, index) => {
              console.log(`   ${index + 1}. ${item.description}`);
              console.log(`      Amount: $${item.amount}`);
              console.log(`      Tax: $${item.tax_amount}`);
              console.log(`      Rate: ${(parseFloat(item.tax_rate) * 100).toFixed(2)}%`);
              
              if (item.tax_items && item.tax_items.length > 0) {
                console.log(`      Tax Components:`);
                item.tax_items.forEach(taxItem => {
                  console.log(`        ${taxItem.name}: ${(parseFloat(taxItem.rate) * 100).toFixed(2)}% = $${taxItem.amount}`);
                });
              }
              console.log('');
            });
          }
          
        } catch (parseError) {
          console.error('❌ Failed to parse response body:', parseError.message);
          throw sdkError;
        }
      } else {
        throw sdkError;
      }
    }

    console.log('');
    console.log('✅ Demo completed successfully!');
    console.log(`🎯 RESULT: Total Tax Amount = $${totalTaxCalculated}`);
    
    return totalTaxCalculated;

  } catch (error) {
    console.error('❌ Error calculating tax:');
    console.error(`   Message: ${error.message}`);
    
    if (error.response) {
      console.error(`   Status: ${error.response.status}`);
      console.error(`   Status Text: ${error.response.statusText}`);
      if (error.response.data) {
        console.error(`   Response Data: ${JSON.stringify(error.response.data, null, 2)}`);
      }
    }
    return null;
  }
}

async function runDemo() {
  console.log('🎯 Kintsugi Tax Platform SDK Demo');
  console.log('   Physical Products Tax Calculation');
  console.log('   Using Official SDK');
  console.log('=' .repeat(60));
  console.log('');

  await calculateTax();
}

if (import.meta.url === `file://${process.argv[1]}`) {
  runDemo().catch(console.error);
}

export {
  calculateTax,
  runDemo,
  config,
  sampleTransactionEstimate
};