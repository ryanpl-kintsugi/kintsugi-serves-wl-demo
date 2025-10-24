import { Template } from 'meteor/templating';
import { ReactiveVar } from 'meteor/reactive-var';
import { Session } from 'meteor/session';
import { Meteor } from 'meteor/meteor';
import { Accounts } from 'meteor/accounts-base';
import { FlowRouter } from 'meteor/ostrio:flow-router-extra';

import './main.html';
import './formSections.html';
import './logs.html';
import './shoppingCart.html';
import './architecture.html';
import './architecture.js';
import { Clients, Logs } from '../lib/collections.js';
import { generateRandomClientData, SAMPLE_DATA, STATE_ADDRESSES } from '../lib/sampleData.js';

// Subscribe to data
Meteor.subscribe('clients');
Meteor.subscribe('logs');

// Theme management
let currentTheme = localStorage.getItem('theme') || 'dark';

// Initialize theme on startup
Meteor.startup(() => {
  applyTheme(currentTheme);
  
  // Initialize dashboard navigation
  initializeDashboardNavigation();
});

// Reactive variables (made global for routes)
window.showClientForm = new ReactiveVar(false);
window.editingClient = new ReactiveVar(null);  
window.selectedClient = new ReactiveVar(null);
window.showUserProfile = new ReactiveVar(false);
window.showHistoricalLogs = new ReactiveVar(false);
window.showArchitecture = new ReactiveVar(false);

// Create local references for backward compatibility
const showClientForm = window.showClientForm;
const editingClient = window.editingClient;
const selectedClient = window.selectedClient;
const showUserProfile = window.showUserProfile;
const showHistoricalLogs = window.showHistoricalLogs;
const showArchitecture = window.showArchitecture;
const activeTab = new ReactiveVar('business');
const loginError = new ReactiveVar('');
const formError = new ReactiveVar('');
const showRetryButton = new ReactiveVar(false);
const formData = new ReactiveVar({});
const apiError = new ReactiveVar('');
const profileError = new ReactiveVar('');
const profileSuccess = new ReactiveVar('');
const showCurrentMonth = new ReactiveVar(true);
const loadingCurrentFilings = new ReactiveVar(false);
const loadingPastFilings = new ReactiveVar(false);
const loadingTransactions = new ReactiveVar(false);
const loadingRegistrations = new ReactiveVar(false);

// Logs variables
const selectedLogDate = new ReactiveVar(new Date().toISOString().split('T')[0]);
const loadingLogs = new ReactiveVar(false);
const logsData = new ReactiveVar([]);

// Table data and state
const currentFilingsData = new ReactiveVar([]);
const pastFilingsData = new ReactiveVar([]);
const transactionsData = new ReactiveVar([]);
const registrationsData = new ReactiveVar([]);
const registrationsError = new ReactiveVar('');
const registrationsPagination = new ReactiveVar({ page: 1, pageSize: 10, total: 0, totalPages: 0 });

// Creation status and steps
const creationSteps = new ReactiveVar([]);
const completionStatus = new ReactiveVar(false);

// Table pagination and search state
const currentFilingsPage = new ReactiveVar(1);
const pastFilingsPage = new ReactiveVar(1);
const transactionsPage = new ReactiveVar(1);
const currentFilingsSearch = new ReactiveVar('');
const pastFilingsSearch = new ReactiveVar('');
const transactionsSearch = new ReactiveVar('');
const currentFilingsSort = new ReactiveVar({ field: '', direction: '' });
const pastFilingsSort = new ReactiveVar({ field: '', direction: '' });
const transactionsSort = new ReactiveVar({ field: '', direction: '' });

const itemsPerPage = 15;

// Shopping cart variables
const showShoppingCart = new ReactiveVar(false);
const shoppingCartStep = new ReactiveVar('products'); // 'products', 'checkout', 'calculation', 'success'
const cartItems = new ReactiveVar([]);
const checkoutData = new ReactiveVar({
  address: {
    street1: '',
    street2: '',
    city: '',
    state: '',
    zipCode: '',
    country: 'US'
  }
});
const calculationResult = new ReactiveVar(null);
const calculationRequestData = new ReactiveVar('');
const calculationResponseData = new ReactiveVar('');
const showCalculationData = new ReactiveVar(false);
const transactionResult = new ReactiveVar(null);
const transactionRequestData = new ReactiveVar('');
const transactionResponseData = new ReactiveVar('');
const showTransactionData = new ReactiveVar(false);

// Helper functions
Template.registerHelper('currentUser', () => Meteor.user());
Template.registerHelper('showClientForm', () => showClientForm.get());
Template.registerHelper('editingClient', () => editingClient.get());
Template.registerHelper('selectedClient', () => selectedClient.get());
Template.registerHelper('showUserProfile', () => showUserProfile.get());
Template.registerHelper('showHistoricalLogs', () => showHistoricalLogs.get());
Template.registerHelper('showArchitecture', () => showArchitecture.get());
Template.registerHelper('isActiveTab', (tab) => activeTab.get() === tab);
Template.registerHelper('loginError', () => loginError.get());
Template.registerHelper('formError', () => formError.get());
Template.registerHelper('showRetryButton', () => showRetryButton.get());
Template.registerHelper('formData', () => formData.get());
Template.registerHelper('apiError', () => apiError.get());
Template.registerHelper('profileError', () => profileError.get());
Template.registerHelper('profileSuccess', () => profileSuccess.get());
Template.registerHelper('showCurrentMonth', () => showCurrentMonth.get());
Template.registerHelper('loadingCurrentFilings', () => loadingCurrentFilings.get());
Template.registerHelper('loadingPastFilings', () => loadingPastFilings.get());
Template.registerHelper('loadingTransactions', () => loadingTransactions.get());
Template.registerHelper('selectedLogDate', () => selectedLogDate.get());
Template.registerHelper('loadingLogs', () => loadingLogs.get());
Template.registerHelper('logsData', () => logsData.get());

Template.registerHelper('eq', (a, b) => a === b);

Template.registerHelper('isEnvironmentSelected', (environment) => {
  const data = formData.get();
  const currentEnvironment = data.kintsugiConfigurations?.environment || 'development';
  return currentEnvironment === environment;
});

// Shopping cart helpers
Template.registerHelper('showShoppingCart', () => showShoppingCart.get());
Template.registerHelper('shoppingCartStep', () => shoppingCartStep.get());
Template.registerHelper('products', () => SAMPLE_DATA.products);
Template.registerHelper('cartItems', () => cartItems.get());
Template.registerHelper('hasCartItems', () => cartItems.get().length > 0);
Template.registerHelper('cartSubtotal', () => {
  return cartItems.get().reduce((total, item) => total + (item.price * item.quantity), 0);
});
Template.registerHelper('checkoutData', () => checkoutData.get());
Template.registerHelper('allStatesWithNames', () => {
  return SAMPLE_DATA.states.map(code => ({
    code: code,
    name: SAMPLE_DATA.stateNames[code]
  }));
});
Template.registerHelper('calculationResult', () => calculationResult.get());
Template.registerHelper('calculationTotal', () => {
  const result = calculationResult.get();
  const subtotal = cartItems.get().reduce((total, item) => total + (item.price * item.quantity), 0);
  
  console.log('🔍 calculationTotal Debug:');
  console.log('   Subtotal:', subtotal);
  console.log('   Result:', result);
  console.log('   Tax amount:', result?.total_tax_amount_calculated);
  
  // Handle error cases or missing tax amount
  if (!result || result.error || !result.total_tax_amount_calculated) {
    console.log('   Returning subtotal only:', subtotal);
    return subtotal;
  }
  
  const taxAmount = parseFloat(result.total_tax_amount_calculated) || 0;
  const total = subtotal + taxAmount;
  console.log('   Tax amount (parsed):', taxAmount);
  console.log('   Final total:', total);
  return total;
});
Template.registerHelper('calculationRequestData', () => calculationRequestData.get());
Template.registerHelper('calculationResponseData', () => calculationResponseData.get());
Template.registerHelper('showCalculationData', () => showCalculationData.get());
Template.registerHelper('transactionResult', () => transactionResult.get());
Template.registerHelper('transactionRequestData', () => transactionRequestData.get());
Template.registerHelper('transactionResponseData', () => transactionResponseData.get());
Template.registerHelper('showTransactionData', () => showTransactionData.get());

Template.registerHelper('formatPrice', (price) => {
  console.log('🔍 formatPrice Debug:', {
    original: price,
    type: typeof price,
    parsed: parseFloat(price),
    formatted: parseFloat(price).toFixed(2)
  });
  return parseFloat(price).toFixed(2);
});

Template.registerHelper('multiply', (a, b) => {
  return parseFloat(a) * parseFloat(b);
});

Template.registerHelper('getCartQuantity', function(productId) {
  const cart = cartItems.get();
  const item = cart.find(item => item.id === productId);
  return item ? item.quantity : 0;
});

Template.registerHelper('getKintsugiEnvironment', (client) => {
  // Check new format first
  if (client.kintsugiConfigurations?.environment) {
    return client.kintsugiConfigurations.environment === 'development' ? 'Dev' : 'Prod';
  }
  // Fallback to old format for backward compatibility
  if (client.kintsugiConfigurations?.useDevelopmentEnvironment !== undefined) {
    return client.kintsugiConfigurations.useDevelopmentEnvironment ? 'Dev' : 'Prod';
  }
  // No Kintsugi configuration
  return null;
});

Template.registerHelper('getEnvironmentTagClass', (client) => {
  // Check new format first
  let isDev = false;
  if (client.kintsugiConfigurations?.environment) {
    isDev = client.kintsugiConfigurations.environment === 'development';
  } else if (client.kintsugiConfigurations?.useDevelopmentEnvironment !== undefined) {
    isDev = client.kintsugiConfigurations.useDevelopmentEnvironment;
  }
  
  return isDev ? '' : 'is-dark'; // Default color for Dev, dark (secondary) for Prod
});

Template.registerHelper('getBusinessStructureLabel', (value) => {
  const structures = SAMPLE_DATA.businessStructures;
  const structure = structures.find(s => s.value === value);
  return structure ? structure.label : value;
});

Template.registerHelper('getFilingFrequencyClass', (frequency) => {
  switch(frequency) {
    case 'MONTHLY': return 'is-success';
    case 'QUARTERLY': return 'is-info';
    case 'SEMI_ANNUALLY': return 'is-warning';
    case 'ANNUALLY': return 'is-danger';
    default: return 'is-light';
  }
});

Template.registerHelper('loadingRegistrations', () => {
  return loadingRegistrations.get();
});

Template.registerHelper('registrationsData', () => {
  return registrationsData.get();
});

Template.registerHelper('registrationsError', () => {
  return registrationsError.get();
});

Template.registerHelper('registrationsPagination', () => {
  return registrationsPagination.get();
});

Template.registerHelper('homeStateCode', () => {
  const client = selectedClient.get();
  return client?.businessAddress?.state || '';
});

Template.registerHelper('eq', (a, b) => {
  return a === b;
});

Template.registerHelper('gt', (a, b) => {
  return a > b;
});

Template.registerHelper('lt', (a, b) => {
  return a < b;
});

Template.registerHelper('add', (a, b) => {
  return a + b;
});

Template.registerHelper('subtract', (a, b) => {
  return a - b;
});

Template.registerHelper('range', (start, end) => {
  const result = [];
  for (let i = start; i <= end; i++) {
    result.push(i);
  }
  return result;
});

Template.registerHelper('creationSteps', () => {
  return creationSteps.get();
});

Template.registerHelper('completionStatus', () => {
  return completionStatus.get();
});

Template.registerHelper('getStepClass', (step) => {
  return step.status || 'pending';
});

Template.registerHelper('or', (a, b) => {
  return a || b;
});

Template.registerHelper('formatDate', (date) => {
  if (!date) return '';
  // Handle date strings like "2015-05-01" to avoid timezone issues
  if (typeof date === 'string' && date.match(/^\d{4}-\d{2}-\d{2}$/)) {
    const [year, month, day] = date.split('-').map(Number);
    return new Intl.DateTimeFormat('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    }).format(new Date(year, month - 1, day)); // month is 0-indexed
  }
  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  }).format(new Date(date));
});

Template.registerHelper('formatDateInput', (date) => {
  if (!date) return '';
  const d = new Date(date);
  return d.toISOString().split('T')[0];
});

Template.registerHelper('formatCurrency', (amount) => {
  if (!amount && amount !== 0) return '0.00';
  return Number(amount).toFixed(2);
});

Template.registerHelper('statusClass', (status) => {
  if (!status) return 'is-pending';
  const lowerStatus = status.toLowerCase();
  if (lowerStatus.includes('filed') || lowerStatus === 'completed') return 'is-filed';
  if (lowerStatus.includes('overdue')) return 'is-overdue';
  if (lowerStatus.includes('draft')) return 'is-draft';
  return 'is-pending';
});

// Log formatting helpers
Template.registerHelper('formatLogDate', (dateString) => {
  if (!dateString) return '';
  
  // Parse the date string properly to avoid timezone issues
  // dateString format is YYYY-MM-DD
  const [year, month, day] = dateString.split('-').map(Number);
  const selectedDate = new Date(year, month - 1, day); // month is 0-indexed
  
  // Check if this is today
  const today = new Date();
  const isToday = selectedDate.getFullYear() === today.getFullYear() &&
                  selectedDate.getMonth() === today.getMonth() &&
                  selectedDate.getDate() === today.getDate();
  
  // Format the date
  const formattedDate = new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  }).format(selectedDate);
  
  // Add "(Today)" if it's today
  return isToday ? `${formattedDate} (Today)` : formattedDate;
});

Template.registerHelper('formatLogTimestamp', (timestamp) => {
  if (!timestamp) return '';
  const user = Meteor.user();
  const timezone = user?.profile?.timezone || 'America/New_York';
  
  return new Intl.DateTimeFormat('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    timeZone: timezone,
    hour12: false
  }).format(new Date(timestamp));
});

Template.registerHelper('logLevelClass', (level) => {
  const levelClasses = {
    'info': 'log-info',
    'warning': 'log-warning', 
    'error': 'log-error',
    'success': 'log-success'
  };
  return levelClasses[level] || 'log-info';
});

Template.registerHelper('logLevelTagClass', (level) => {
  const tagClasses = {
    'info': 'is-info',
    'warning': 'is-warning',
    'error': 'is-danger', 
    'success': 'is-success'
  };
  return tagClasses[level] || 'is-info';
});

Template.registerHelper('formatLogDetails', (details) => {
  if (!details) return '';
  if (typeof details === 'string') return details;
  
  // Special handling for Kintsugi API logs with pre-formatted JSON
  if (details.apiRequest || details.apiResponse || details.apiError) {
    const formattedDetails = { ...details };
    
    // Keep apiRequest, apiResponse, and apiError as-is if they're already formatted strings
    const result = JSON.stringify(formattedDetails, (key, value) => {
      if ((key === 'apiRequest' || key === 'apiResponse' || key === 'apiError') && typeof value === 'string') {
        // Return a placeholder that we'll replace later
        return `__JSON_PLACEHOLDER_${key}__`;
      }
      return value;
    }, 2);
    
    // Replace placeholders with the actual formatted JSON
    let finalResult = result;
    if (details.apiRequest && typeof details.apiRequest === 'string') {
      finalResult = finalResult.replace(`"__JSON_PLACEHOLDER_apiRequest__"`, details.apiRequest);
    }
    if (details.apiResponse && typeof details.apiResponse === 'string') {
      finalResult = finalResult.replace(`"__JSON_PLACEHOLDER_apiResponse__"`, details.apiResponse);
    }
    if (details.apiError && typeof details.apiError === 'string') {
      finalResult = finalResult.replace(`"__JSON_PLACEHOLDER_apiError__"`, details.apiError);
    }
    
    return finalResult;
  }
  
  return JSON.stringify(details, null, 2);
});

Template.registerHelper('stringifyDetails', (details) => {
  if (!details) return '';
  if (typeof details === 'string') return details;
  
  // Special handling for Kintsugi API logs with pre-formatted JSON
  if (details.apiRequest || details.apiResponse || details.apiError) {
    const formattedDetails = { ...details };
    
    // Keep apiRequest, apiResponse, and apiError as-is if they're already formatted strings
    const result = JSON.stringify(formattedDetails, (key, value) => {
      if ((key === 'apiRequest' || key === 'apiResponse' || key === 'apiError') && typeof value === 'string') {
        // Return a placeholder that we'll replace later
        return `__JSON_PLACEHOLDER_${key}__`;
      }
      return value;
    }, 2);
    
    // Replace placeholders with the actual formatted JSON
    let finalResult = result;
    if (details.apiRequest && typeof details.apiRequest === 'string') {
      finalResult = finalResult.replace(`"__JSON_PLACEHOLDER_apiRequest__"`, details.apiRequest);
    }
    if (details.apiResponse && typeof details.apiResponse === 'string') {
      finalResult = finalResult.replace(`"__JSON_PLACEHOLDER_apiResponse__"`, details.apiResponse);
    }
    if (details.apiError && typeof details.apiError === 'string') {
      finalResult = finalResult.replace(`"__JSON_PLACEHOLDER_apiError__"`, details.apiError);
    }
    
    return finalResult;
  }
  
  return JSON.stringify(details, null, 2);
});

Template.registerHelper('states', () => SAMPLE_DATA.states);
Template.registerHelper('businessStructures', () => SAMPLE_DATA.businessStructures);

// Helper for conditional selected attribute
Template.registerHelper('selectedIf', (value, currentValue) => {
  return value === currentValue ? 'selected' : '';
});

// Helper for conditional checked attribute
Template.registerHelper('checkedIf', (value) => {
  return value ? 'checked' : '';
});

// Helper for conditional visibility classes
Template.registerHelper('hiddenUnless', (condition) => {
  return condition ? '' : 'is-hidden';
});

// Login Page
Template.loginPage.events({
  'submit .login-form'(event) {
    event.preventDefault();
    
    const username = event.target.username.value;
    const password = event.target.password.value;
    
    Meteor.loginWithPassword(username, password, (error) => {
      if (error) {
        loginError.set('Invalid username or password');
      } else {
        loginError.set('');
      }
    });
  }
});

Template.loginPage.onRendered(function() {
  // Apply theme to login page
  applyTheme(currentTheme);
});

// Dashboard
Template.dashboard.events({
  'click .logout-btn'() {
    Meteor.logout();
  },
  
  'click .dashboard-btn'() {
    FlowRouter.go('/');
    formData.set({});
    formError.set('');
    apiError.set('');
  },
  
  'click .sidebar .create-client-btn'() {
    FlowRouter.go('/create-client');
    formData.set({});
    activeTab.set('business');
    formError.set('');
    apiError.set('');
  },
  
  'click .historical-logs-btn'() {
    FlowRouter.go('/logs');
  },
  
  'click .user-profile-btn'() {
    FlowRouter.go('/profile');
    profileError.set('');
    profileSuccess.set('');
  },
  
  'click .architecture-btn'() {
    FlowRouter.go('/architecture');
  },
  
  'click .theme-toggle'() {
    toggleTheme();
  }
});

Template.dashboard.onRendered(function() {
  // Update theme toggle icon and logo when template renders
  updateThemeToggleIcon();
  updateLogo();
});

// Client List
Template.clientList.helpers({
  clients() {
    return Clients.find({}, { sort: { createdAt: -1 } });
  }
});

Template.clientList.events({
  'click .create-client-btn'() {
    FlowRouter.go('/create-client');
    formData.set({});
    activeTab.set('business');
    formError.set('');
  },
  
  'click .edit-client-btn'(event) {
    console.log('Edit client button clicked');
    event.preventDefault();
    event.stopPropagation();
    
    const clientId = event.currentTarget.getAttribute('data-id');
    console.log('Client ID:', clientId);
    
    // Navigate to edit route
    FlowRouter.go('/client/' + clientId + '/edit');
    
    // Set form data for editing
    const client = Clients.findOne(clientId);
    if (client) {
      formData.set(client);
      activeTab.set('business');
      formError.set('');
      
      // Populate form fields after a short delay to ensure template is rendered
      setTimeout(() => {
        populateFormFields(client);
      }, 100);
    } else {
      console.error('Client not found for ID:', clientId);
    }
  },
  
  'click .delete-client-btn'(event) {
    const clientId = event.currentTarget.getAttribute('data-id');
    
    if (confirm('Are you sure you want to delete this client?')) {
      Meteor.call('clients.remove', clientId, (error) => {
        if (error) {
          alert('Error deleting client: ' + error.message);
        }
      });
    }
  },
  
  'click tbody tr'(event) {
    // Don't trigger if clicking on action buttons
    if (event.target.closest('.buttons') || event.target.closest('button')) return;
    
    const clientId = this._id;
    
    // Navigate to client dashboard route
    FlowRouter.go('/client/' + clientId);
    
    // Clear errors
    apiError.set('');
  }
});

// Client Form
// Client Dashboard
Template.clientDashboard.helpers({
  missingKintsugiConfig() {
    const client = selectedClient.get();
    if (!client) return false;
    return !client.kintsugiConfigurations?.organizationId || !client.kintsugiConfigurations?.apiKey;
  },
  
  notifications() {
    // Mock notifications for now
    return [
      {
        title: 'California Sales Tax Filing Due',
        message: 'Your California sales tax filing is due in 5 days.',
        date: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000)
      },
      {
        title: 'New Transaction Imported',
        message: '15 new transactions have been imported from your e-commerce platform.',
        date: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000)
      },
      {
        title: 'Filing Status Update',
        message: 'Your Texas Q4 filing has been successfully submitted.',
        date: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000)
      }
    ];
  }
});

// Current Filings Table Helpers
Template.currentFilingsTable.helpers({
  currentFilings() {
    return currentFilingsData.get();
  }
});

// Past Filings Table Helpers  
Template.pastFilingsTable.helpers({
  pastFilings() {
    return pastFilingsData.get();
  }
});

// Filings Table Helpers
Template.filingsTable.helpers({
  filteredFilings() {
    const filings = this.filings || [];
    const tableId = this.tableId;
    let searchTerm = '';
    let sortConfig = { field: '', direction: '' };
    let currentPage = 1;
    
    // Get the right reactive variables based on table ID
    if (tableId === 'current-filings') {
      searchTerm = currentFilingsSearch.get();
      sortConfig = currentFilingsSort.get();
      currentPage = currentFilingsPage.get();
    } else if (tableId === 'past-filings') {
      searchTerm = pastFilingsSearch.get();
      sortConfig = pastFilingsSort.get();
      currentPage = pastFilingsPage.get();
    }
    
    // Filter by search term
    let filtered = filings;
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filings.filter(filing => 
        (filing.jurisdiction || '').toLowerCase().includes(term) ||
        (filing.status || '').toLowerCase().includes(term) ||
        (filing.liability || '').toString().includes(term)
      );
    }
    
    // Sort data
    if (sortConfig.field) {
      filtered.sort((a, b) => {
        let aVal = a[sortConfig.field] || '';
        let bVal = b[sortConfig.field] || '';
        
        // Handle different data types
        if (sortConfig.field === 'liability') {
          aVal = parseFloat(aVal) || 0;
          bVal = parseFloat(bVal) || 0;
        } else if (sortConfig.field === 'period') {
          aVal = new Date(aVal);
          bVal = new Date(bVal);
        } else {
          aVal = aVal.toString().toLowerCase();
          bVal = bVal.toString().toLowerCase();
        }
        
        if (aVal < bVal) return sortConfig.direction === 'asc' ? -1 : 1;
        if (aVal > bVal) return sortConfig.direction === 'asc' ? 1 : -1;
        return 0;
      });
    }
    
    // Paginate
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    
    return filtered.slice(startIndex, endIndex);
  },
  
  hasMultiplePages() {
    const filings = this.filings || [];
    const tableId = this.tableId;
    let searchTerm = '';
    
    if (tableId === 'current-filings') {
      searchTerm = currentFilingsSearch.get();
    } else if (tableId === 'past-filings') {
      searchTerm = pastFilingsSearch.get();
    }
    
    // Filter by search term to get accurate count
    let filtered = filings;
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filings.filter(filing => 
        (filing.jurisdiction || '').toLowerCase().includes(term) ||
        (filing.status || '').toLowerCase().includes(term) ||
        (filing.liability || '').toString().includes(term)
      );
    }
    
    return filtered.length > itemsPerPage;
  },
  
  pages() {
    const filings = this.filings || [];
    const tableId = this.tableId;
    let searchTerm = '';
    let currentPage = 1;
    
    if (tableId === 'current-filings') {
      searchTerm = currentFilingsSearch.get();
      currentPage = currentFilingsPage.get();
    } else if (tableId === 'past-filings') {
      searchTerm = pastFilingsSearch.get();
      currentPage = pastFilingsPage.get();
    }
    
    // Filter to get accurate count
    let filtered = filings;
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filings.filter(filing => 
        (filing.jurisdiction || '').toLowerCase().includes(term) ||
        (filing.status || '').toLowerCase().includes(term) ||
        (filing.liability || '').toString().includes(term)
      );
    }
    
    const totalPages = Math.ceil(filtered.length / itemsPerPage);
    const pages = [];
    
    for (let i = 1; i <= totalPages; i++) {
      pages.push({
        number: i,
        isCurrent: i === currentPage
      });
    }
    
    return pages;
  },
  
  hasPrevPage() {
    const tableId = this.tableId;
    let currentPage = 1;
    
    if (tableId === 'current-filings') {
      currentPage = currentFilingsPage.get();
    } else if (tableId === 'past-filings') {
      currentPage = pastFilingsPage.get();
    }
    
    return currentPage > 1;
  },
  
  hasNextPage() {
    const filings = this.filings || [];
    const tableId = this.tableId;
    let searchTerm = '';
    let currentPage = 1;
    
    if (tableId === 'current-filings') {
      searchTerm = currentFilingsSearch.get();
      currentPage = currentFilingsPage.get();
    } else if (tableId === 'past-filings') {
      searchTerm = pastFilingsSearch.get();
      currentPage = pastFilingsPage.get();
    }
    
    // Filter to get accurate count
    let filtered = filings;
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filings.filter(filing => 
        (filing.jurisdiction || '').toLowerCase().includes(term) ||
        (filing.status || '').toLowerCase().includes(term) ||
        (filing.liability || '').toString().includes(term)
      );
    }
    
    const totalPages = Math.ceil(filtered.length / itemsPerPage);
    return currentPage < totalPages;
  },
  
  prevPage() {
    const tableId = this.tableId;
    let currentPage = 1;
    
    if (tableId === 'current-filings') {
      currentPage = currentFilingsPage.get();
    } else if (tableId === 'past-filings') {
      currentPage = pastFilingsPage.get();
    }
    
    return Math.max(1, currentPage - 1);
  },
  
  nextPage() {
    const tableId = this.tableId;
    let currentPage = 1;
    
    if (tableId === 'current-filings') {
      currentPage = currentFilingsPage.get();
    } else if (tableId === 'past-filings') {
      currentPage = pastFilingsPage.get();
    }
    
    return currentPage + 1;
  },
  
  jurisdictionDisplay() {
    // Combine state name and country code: "California, US" or just "US" if no state
    if (this.stateName) {
      return `${this.stateName} ${this.countryCode}`;
    }
    return this.countryCode || 'Unknown';
  },
  
  filingPeriodRange() {
    // Format as date range: "Feb 01, 2025 - Feb 28, 2025"
    if (this.startDate && this.endDate) {
      try {
        const startFormatted = new Date(this.startDate).toLocaleDateString('en-US', {
          month: 'short',
          day: '2-digit',
          year: 'numeric'
        });
        const endFormatted = new Date(this.endDate).toLocaleDateString('en-US', {
          month: 'short',
          day: '2-digit',
          year: 'numeric'
        });
        return `${startFormatted} - ${endFormatted}`;
      } catch (e) {
        console.error('Date formatting error:', e, this);
        return `${this.startDate} - ${this.endDate}`;
      }
    }
    return this.startDate || this.endDate || 'No dates available';
  },
  
  filedOnDisplay() {
    // Show date filed or dash if not filed
    if (this.dateFiled) {
      return new Date(this.dateFiled).toLocaleDateString('en-US', {
        month: 'short',
        day: '2-digit',
        year: 'numeric'
      });
    }
    return '-';
  },
  
  statusClass() {
    // Return appropriate Bulma CSS class based on status
    switch (this.status?.toUpperCase()) {
      case 'FILED':
        return 'is-success';
      case 'FILING':
        return 'is-info';
      case 'UNFILED':
        return 'is-warning';
      default:
        return 'is-light';
    }
  }
});

// Transactions Table Helpers
Template.transactionsTable.helpers({
  filteredTransactions() {
    const transactions = transactionsData.get();
    const searchTerm = transactionsSearch.get();
    const sortConfig = transactionsSort.get();
    const currentPage = transactionsPage.get();
    
    // Filter by search term
    let filtered = transactions;
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = transactions.filter(transaction => 
        (transaction.externalId || '').toLowerCase().includes(term) ||
        (transaction.jurisdiction || '').toLowerCase().includes(term) ||
        (transaction.country || '').toLowerCase().includes(term) ||
        (transaction.total || '').toString().includes(term) ||
        (transaction.taxAmount || '').toString().includes(term)
      );
    }
    
    // Sort data
    if (sortConfig.field) {
      filtered.sort((a, b) => {
        let aVal = a[sortConfig.field] || '';
        let bVal = b[sortConfig.field] || '';
        
        // Handle different data types
        if (sortConfig.field === 'total' || sortConfig.field === 'taxAmount') {
          aVal = parseFloat(aVal) || 0;
          bVal = parseFloat(bVal) || 0;
        } else {
          aVal = aVal.toString().toLowerCase();
          bVal = bVal.toString().toLowerCase();
        }
        
        if (aVal < bVal) return sortConfig.direction === 'asc' ? -1 : 1;
        if (aVal > bVal) return sortConfig.direction === 'asc' ? 1 : -1;
        return 0;
      });
    }
    
    // Paginate
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    
    return filtered.slice(startIndex, endIndex);
  },
  
  hasMultiplePages() {
    const transactions = transactionsData.get();
    const searchTerm = transactionsSearch.get();
    
    // Filter by search term to get accurate count
    let filtered = transactions;
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = transactions.filter(transaction => 
        (transaction.externalId || '').toLowerCase().includes(term) ||
        (transaction.jurisdiction || '').toLowerCase().includes(term) ||
        (transaction.country || '').toLowerCase().includes(term) ||
        (transaction.total || '').toString().includes(term) ||
        (transaction.taxAmount || '').toString().includes(term)
      );
    }
    
    return filtered.length > itemsPerPage;
  },
  
  pages() {
    const transactions = transactionsData.get();
    const searchTerm = transactionsSearch.get();
    const currentPage = transactionsPage.get();
    
    // Filter to get accurate count
    let filtered = transactions;
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = transactions.filter(transaction => 
        (transaction.externalId || '').toLowerCase().includes(term) ||
        (transaction.jurisdiction || '').toLowerCase().includes(term) ||
        (transaction.country || '').toLowerCase().includes(term) ||
        (transaction.total || '').toString().includes(term) ||
        (transaction.taxAmount || '').toString().includes(term)
      );
    }
    
    const totalPages = Math.ceil(filtered.length / itemsPerPage);
    const pages = [];
    
    for (let i = 1; i <= totalPages; i++) {
      pages.push({
        number: i,
        isCurrent: i === currentPage
      });
    }
    
    return pages;
  },
  
  hasPrevPage() {
    return transactionsPage.get() > 1;
  },
  
  hasNextPage() {
    const transactions = transactionsData.get();
    const searchTerm = transactionsSearch.get();
    const currentPage = transactionsPage.get();
    
    // Filter to get accurate count
    let filtered = transactions;
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = transactions.filter(transaction => 
        (transaction.externalId || '').toLowerCase().includes(term) ||
        (transaction.jurisdiction || '').toLowerCase().includes(term) ||
        (transaction.country || '').toLowerCase().includes(term) ||
        (transaction.total || '').toString().includes(term) ||
        (transaction.taxAmount || '').toString().includes(term)
      );
    }
    
    const totalPages = Math.ceil(filtered.length / itemsPerPage);
    return currentPage < totalPages;
  },
  
  prevPage() {
    return Math.max(1, transactionsPage.get() - 1);
  },
  
  nextPage() {
    return transactionsPage.get() + 1;
  },
  
  transactionDateDisplay() {
    // Format transaction date as "Month Day, Year"
    if (this.date) {
      return new Date(this.date).toLocaleDateString('en-US', {
        month: 'long',
        day: 'numeric',
        year: 'numeric'
      });
    }
    return '-';
  }
});

Template.clientDashboard.events({
  'click .back-to-dashboard-btn'() {
    FlowRouter.go('/');
    apiError.set('');
  },
  
  'click .refresh-dashboard-btn'(event) {
    const clientId = $(event.currentTarget).data('id');
    const client = Clients.findOne(clientId);
    
    if (client) {
      console.log('🔄 Refreshing dashboard for client:', client.businessLegalEntity);
      
      // Log dashboard refresh request  
      Meteor.call('logs.clientDashboardRefresh', clientId, client.businessLegalEntity);
      
      // Clear any existing errors
      apiError.set('');
      
      // Reload all dashboard data
      window.loadClientDashboardData(client);
    }
  },
  
  'click .edit-client-btn'(event) {
    console.log('Edit client button clicked from clientDashboard');
    event.preventDefault();
    event.stopPropagation();
    
    const clientId = event.currentTarget.getAttribute('data-id');
    console.log('Client ID:', clientId);
    
    // Navigate to edit route
    FlowRouter.go('/client/' + clientId + '/edit');
    
    // Set form data for editing
    const client = Clients.findOne(clientId);
    if (client) {
      formData.set(client);
      activeTab.set('business');
      formError.set('');
      
      // Populate form fields after a short delay to ensure template is rendered
      setTimeout(() => {
        populateFormFields(client);
      }, 100);
    } else {
      console.error('Client not found for ID:', clientId);
    }
  },
  
  'click .mock-checkout-btn'(event) {
    console.log('Mock checkout button clicked!');
    event.preventDefault();
    event.stopPropagation();
    
    // Reset shopping cart state
    cartItems.set([]);
    shoppingCartStep.set('products');
    showCalculationData.set(false);
    showTransactionData.set(false);
    calculationResult.set(null);
    transactionResult.set(null);
    
    // Show the shopping cart modal
    showShoppingCart.set(true);
    console.log('Shopping cart modal should now be visible:', showShoppingCart.get());
    
    // Prevent body scrolling when modal is open
    document.body.style.overflow = 'hidden';
  },
  
  'click .dismiss-error-btn'() {
    apiError.set('');
  },
  
  'click .current-month-btn'() {
    showCurrentMonth.set(true);
    const client = selectedClient.get();
    if (client) loadCurrentFilings(client);
  },
  
  'click .next-month-btn'() {
    showCurrentMonth.set(false);
    const client = selectedClient.get();
    if (client) loadCurrentFilings(client);
  },
  
  'click .api-key-toggle'(event) {
    const input = event.currentTarget.closest('.control').querySelector('.api-key-field');
    const icon = event.currentTarget;
    
    if (input.type === 'password') {
      input.type = 'text';
      icon.classList.remove('fa-eye');
      icon.classList.add('fa-eye-slash');
      icon.title = 'Hide API Key';
    } else {
      input.type = 'password';
      icon.classList.remove('fa-eye-slash');
      icon.classList.add('fa-eye');
      icon.title = 'Show API Key';
    }
    
    // Re-size the input after toggling visibility
    setTimeout(() => autoSizeInputs(), 10);
  },
  
  'click .api-key-field'(event) {
    const input = event.currentTarget;
    const apiKey = input.getAttribute('data-api-key');
    
    if (apiKey && navigator.clipboard) {
      navigator.clipboard.writeText(apiKey).then(() => {
        // Show temporary notification
        const notification = document.createElement('div');
        notification.className = 'notification is-success is-small';
        notification.style.position = 'fixed';
        notification.style.top = '20px';
        notification.style.right = '20px';
        notification.style.zIndex = '9999';
        notification.innerHTML = '<strong>Copied!</strong> API key copied to clipboard';
        
        document.body.appendChild(notification);
        
        // Remove notification after 2 seconds
        setTimeout(() => {
          if (document.body.contains(notification)) {
            document.body.removeChild(notification);
          }
        }, 2000);
      }).catch(err => {
        console.error('Failed to copy API key:', err);
        // Fallback: select the text
        input.select();
      });
    }
  }
});

// Client Dashboard Template
Template.clientDashboard.onRendered(function() {
  console.log('Client dashboard rendered, initializing navigation...');
  // Initialize navigation after a short delay to ensure DOM is ready
  setTimeout(() => {
    initializeDashboardNavigation();
    // Auto-size inputs to fit content
    autoSizeInputs();
  }, 100);
});

// Additional events for clientDashboard
Template.clientDashboard.events({
  'click .retry-registrations-btn'() {
    const client = selectedClient.get();
    if (client) {
      loadRegistrations(client);
    }
  },
  
  'click .pagination-link:not(.is-disabled)'(event) {
    const page = parseInt(event.currentTarget.getAttribute('data-page'));
    const client = selectedClient.get();
    if (client && page) {
      loadRegistrations(client, page);
    }
  },
  
  'click .pagination-previous:not(.is-disabled)'(event) {
    const page = parseInt(event.currentTarget.getAttribute('data-page'));
    const client = selectedClient.get();
    if (client && page) {
      loadRegistrations(client, page);
    }
  },
  
  'click .pagination-next:not(.is-disabled)'(event) {
    const page = parseInt(event.currentTarget.getAttribute('data-page'));
    const client = selectedClient.get();
    if (client && page) {
      loadRegistrations(client, page);
    }
  }
});

// Auto-size input fields to fit their content
function autoSizeInputs() {
  const autoSizeInputs = document.querySelectorAll('.auto-size-input');
  
  autoSizeInputs.forEach(input => {
    if (input.value) {
      // Create a temporary span to measure text width
      const span = document.createElement('span');
      span.style.font = window.getComputedStyle(input).font;
      span.style.visibility = 'hidden';
      span.style.position = 'absolute';
      span.style.whiteSpace = 'nowrap';
      span.textContent = input.value;
      
      document.body.appendChild(span);
      const textWidth = span.offsetWidth;
      document.body.removeChild(span);
      
      // Add some padding (20px) and set the width
      input.style.width = (textWidth + 30) + 'px';
    }
  });
}

// Table Events
Template.filingsTable.events({
  'input .search-input'(event) {
    const tableId = event.target.getAttribute('data-table');
    const searchTerm = event.target.value;
    
    if (tableId === 'current-filings') {
      currentFilingsSearch.set(searchTerm);
      currentFilingsPage.set(1); // Reset to first page
    } else if (tableId === 'past-filings') {
      pastFilingsSearch.set(searchTerm);
      pastFilingsPage.set(1); // Reset to first page
    }
  },
  
  'click .sortable'(event) {
    const tableId = this.tableId;
    const field = event.currentTarget.getAttribute('data-sort');
    
    let sortConfig;
    if (tableId === 'current-filings') {
      sortConfig = currentFilingsSort.get();
    } else if (tableId === 'past-filings') {
      sortConfig = pastFilingsSort.get();
    }
    
    let direction = 'asc';
    if (sortConfig.field === field && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    
    const newSort = { field, direction };
    
    if (tableId === 'current-filings') {
      currentFilingsSort.set(newSort);
    } else if (tableId === 'past-filings') {
      pastFilingsSort.set(newSort);
    }
    
    // Update sort icons
    setTimeout(() => {
      const table = document.getElementById(tableId);
      if (table) {
        // Remove all sort classes
        table.querySelectorAll('.sortable').forEach(header => {
          header.classList.remove('sort-asc', 'sort-desc');
        });
        
        // Add sort class to clicked header
        event.currentTarget.classList.add(`sort-${direction}`);
      }
    }, 10);
  },
  
  'click .pagination-link'(event) {
    const tableId = this.tableId;
    const page = parseInt(event.currentTarget.getAttribute('data-page'));
    
    if (tableId === 'current-filings') {
      currentFilingsPage.set(page);
    } else if (tableId === 'past-filings') {
      pastFilingsPage.set(page);
    }
  },
  
  'click .pagination-previous'(event) {
    const tableId = this.tableId;
    const page = parseInt(event.currentTarget.getAttribute('data-page'));
    
    if (page && tableId === 'current-filings') {
      currentFilingsPage.set(page);
    } else if (page && tableId === 'past-filings') {
      pastFilingsPage.set(page);
    }
  },
  
  'click .pagination-next'(event) {
    const tableId = this.tableId;
    const page = parseInt(event.currentTarget.getAttribute('data-page'));
    
    if (page && tableId === 'current-filings') {
      currentFilingsPage.set(page);
    } else if (page && tableId === 'past-filings') {
      pastFilingsPage.set(page);
    }
  },

  'click .approve-filing-btn'(event) {
    event.preventDefault();
    
    const button = event.currentTarget;
    const filingId = button.getAttribute('data-filing-id');
    const jurisdiction = button.getAttribute('data-jurisdiction');
    const clientId = selectedClient.get()?._id;
    
    if (!filingId || !clientId) {
      console.error('Missing filing ID or client ID for approval');
      return;
    }

    // Disable button and show loading state
    button.disabled = true;
    const originalContent = button.innerHTML;
    button.innerHTML = '<span class="icon"><div class="spinner"></div></span><span>Approving...</span>';
    
    console.log(`🚀 Approving filing ${filingId} for jurisdiction ${jurisdiction}`);

    Meteor.call('kintsugi.approveFiling', clientId, filingId, (error, result) => {
      if (error) {
        console.error('Filing approval failed:', error);
        
        // Show error message
        apiError.set(`Filing approval failed: ${error.message}`);
        
        // Restore button
        button.disabled = false;
        button.innerHTML = originalContent;
        
        // Clear error after 5 seconds
        setTimeout(() => {
          apiError.set('');
        }, 5000);
      } else {
        console.log('✅ Filing approved successfully:', result);
        
        // Update button to show approved state
        button.disabled = true;
        button.innerHTML = '<span class="icon"><i class="fas fa-check-circle"></i></span><span>Approved</span>';
        
        // Refresh filings data to show updated status
        if (window.loadCurrentFilings) {
          window.loadCurrentFilings(selectedClient.get());
        }
        
        // Show success message briefly
        const successMessage = document.createElement('div');
        successMessage.className = 'notification is-success is-small';
        successMessage.style.position = 'fixed';
        successMessage.style.top = '20px';
        successMessage.style.right = '20px';
        successMessage.style.zIndex = '9999';
        successMessage.innerHTML = `<strong>Success!</strong> Filing ${filingId} approved for ${jurisdiction}`;
        
        document.body.appendChild(successMessage);
        
        // Remove success message after 3 seconds
        setTimeout(() => {
          if (document.body.contains(successMessage)) {
            document.body.removeChild(successMessage);
          }
        }, 3000);
      }
    });
  }
});

Template.transactionsTable.events({
  'input .search-input'(event) {
    const searchTerm = event.target.value;
    transactionsSearch.set(searchTerm);
    transactionsPage.set(1); // Reset to first page
  },
  
  'click .sortable'(event) {
    const field = event.currentTarget.getAttribute('data-sort');
    const sortConfig = transactionsSort.get();
    
    let direction = 'asc';
    if (sortConfig.field === field && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    
    transactionsSort.set({ field, direction });
    
    // Update sort icons
    setTimeout(() => {
      const table = document.getElementById('transactions');
      if (table) {
        // Remove all sort classes
        table.querySelectorAll('.sortable').forEach(header => {
          header.classList.remove('sort-asc', 'sort-desc');
        });
        
        // Add sort class to clicked header
        event.currentTarget.classList.add(`sort-${direction}`);
      }
    }, 10);
  },
  
  'click .pagination-link'(event) {
    const page = parseInt(event.currentTarget.getAttribute('data-page'));
    transactionsPage.set(page);
  },
  
  'click .pagination-previous'(event) {
    const page = parseInt(event.currentTarget.getAttribute('data-page'));
    if (page) transactionsPage.set(page);
  },
  
  'click .pagination-next'(event) {
    const page = parseInt(event.currentTarget.getAttribute('data-page'));
    if (page) transactionsPage.set(page);
  }
});

// User Profile
Template.userProfile.helpers({
  userProfile() {
    const user = Meteor.user();
    if (!user) return {};
    
    // Return user profile with defaults
    return {
      displayName: user.profile?.displayName || user.username || '',
      email: user.emails?.[0]?.address || '',
      timezone: user.profile?.timezone || '',
      dateFormat: user.profile?.dateFormat || 'MM/DD/YYYY',
      currency: user.profile?.currency || 'USD',
      themePreference: user.profile?.themePreference || 'auto',
      notifications: {
        filingReminders: user.profile?.notifications?.filingReminders !== false,
        transactionUpdates: user.profile?.notifications?.transactionUpdates !== false,
        systemUpdates: user.profile?.notifications?.systemUpdates !== false,
        emailDigest: user.profile?.notifications?.emailDigest !== false
      },
      kintsugiApiKeys: {
        production: user.profile?.kintsugiApiKeys?.production || '',
        development: user.profile?.kintsugiApiKeys?.development || ''
      },
      kintsugiOrgIds: {
        production: user.profile?.kintsugiOrgIds?.production || '',
        development: user.profile?.kintsugiOrgIds?.development || ''
      }
    };
  },
  
  timezones() {
    return [
      { value: 'America/New_York', label: 'Eastern Time (ET)' },
      { value: 'America/Chicago', label: 'Central Time (CT)' },
      { value: 'America/Denver', label: 'Mountain Time (MT)' },
      { value: 'America/Los_Angeles', label: 'Pacific Time (PT)' },
      { value: 'America/Anchorage', label: 'Alaska Time (AKT)' },
      { value: 'Pacific/Honolulu', label: 'Hawaii Time (HST)' },
      { value: 'UTC', label: 'Coordinated Universal Time (UTC)' },
      { value: 'Europe/London', label: 'British Time (GMT/BST)' },
      { value: 'Europe/Paris', label: 'Central European Time (CET)' },
      { value: 'Europe/Berlin', label: 'Central European Time (CET)' },
      { value: 'Asia/Tokyo', label: 'Japan Standard Time (JST)' },
      { value: 'Asia/Shanghai', label: 'China Standard Time (CST)' },
      { value: 'Australia/Sydney', label: 'Australian Eastern Time (AET)' }
    ];
  }
});

// Historical Logs Template
Template.historicalLogs.helpers({
  selectedLogDate() {
    return selectedLogDate.get();
  },
  
  loadingLogs() {
    return loadingLogs.get();
  },
  
  logsData() {
    const selectedDate = selectedLogDate.get();
    if (!selectedDate) return [];
    
    const startOfDay = new Date(selectedDate + 'T00:00:00');
    const endOfDay = new Date(selectedDate + 'T23:59:59');
    
    return Logs.find({
      timestamp: {
        $gte: startOfDay,
        $lte: endOfDay
      }
    }, {
      sort: { timestamp: -1 }
    }).fetch();
  }
});

Template.historicalLogs.events({
  'click .back-to-dashboard-btn'() {
    FlowRouter.go('/');
  },
  
  'change .date-selector'(event) {
    const newDate = event.target.value;
    selectedLogDate.set(newDate);
  },
  
  'click .log-header'(event) {
    const logEntry = event.currentTarget.closest('.log-entry');
    const detailsDiv = logEntry.querySelector('.log-details');
    const toggleIcon = logEntry.querySelector('.toggle-details i');
    
    if (detailsDiv) {
      if (detailsDiv.style.display === 'none') {
        detailsDiv.style.display = 'block';
        toggleIcon.classList.add('expanded');
        toggleIcon.classList.remove('fa-chevron-down');
        toggleIcon.classList.add('fa-chevron-up');
      } else {
        detailsDiv.style.display = 'none';
        toggleIcon.classList.remove('expanded');
        toggleIcon.classList.remove('fa-chevron-up');
        toggleIcon.classList.add('fa-chevron-down');
      }
    }
  },
  
  'click .copy-details-btn'(event) {
    const details = event.currentTarget.getAttribute('data-details');
    
    if (details && navigator.clipboard) {
      navigator.clipboard.writeText(details).then(() => {
        // Show temporary notification
        const notification = document.createElement('div');
        notification.className = 'notification is-success is-small';
        notification.style.position = 'fixed';
        notification.style.top = '20px';
        notification.style.right = '20px';
        notification.style.zIndex = '9999';
        notification.innerHTML = '<strong>Copied!</strong> Log details copied to clipboard';
        
        document.body.appendChild(notification);
        
        // Remove notification after 2 seconds
        setTimeout(() => {
          if (document.body.contains(notification)) {
            document.body.removeChild(notification);
          }
        }, 2000);
      }).catch(err => {
        console.error('Failed to copy log details:', err);
      });
    }
  }
});

Template.historicalLogs.onRendered(function() {
  // Set default date to today
  const today = new Date().toISOString().split('T')[0];
  selectedLogDate.set(today);
});

Template.userProfile.events({
  'click .back-to-dashboard-btn'() {
    FlowRouter.go('/');
    profileError.set('');
    profileSuccess.set('');
  },
  
  'click .dismiss-profile-error-btn'() {
    profileError.set('');
  },
  
  'click .dismiss-profile-success-btn'() {
    profileSuccess.set('');
  },
  
  'submit #profileForm'(event) {
    event.preventDefault();
    
    const formData = {};
    const formElements = event.target.elements;
    
    // Collect form data
    for (let i = 0; i < formElements.length; i++) {
      const element = formElements[i];
      if (element.name) {
        if (element.type === 'checkbox') {
          setNestedProperty(formData, element.name, element.checked);
        } else if (element.value) {
          setNestedProperty(formData, element.name, element.value);
        }
      }
    }
    
    // Validate required fields
    if (!formData.timezone) {
      profileError.set('Timezone is required');
      return;
    }
    
    // Save profile data
    Meteor.call('user.updateProfile', formData, (error) => {
      if (error) {
        profileError.set('Error saving profile: ' + error.message);
        profileSuccess.set('');
      } else {
        profileSuccess.set('Profile settings saved successfully!');
        profileError.set('');
        
        // Apply theme preference if changed
        if (formData.themePreference && formData.themePreference !== 'auto') {
          currentTheme = formData.themePreference;
          applyTheme(currentTheme);
          localStorage.setItem('theme', currentTheme);
        }
      }
    });
  }
});


Template.clientForm.events({
  'click .cancel-btn'() {
    showClientForm.set(false);
    editingClient.set(null);
    selectedClient.set(null);
    formData.set({});
    formError.set('');
    showRetryButton.set(false);
  },

  'click .retry-btn'() {
    if (window.retryContext) {
      showRetryButton.set(false);
      window.retryKintsugiCall(window.retryContext.currentCallIndex);
    }
  },
  
  'click .return-dashboard-btn'() {
    // Clear creation state and return to dashboard
    creationSteps.set([]);
    completionStatus.set(false);
    document.querySelector('#clientForm')?.classList.remove('form-disabled');
    FlowRouter.go('/');
  },
  
  'click .generate-random-btn'() {
    const randomData = generateRandomClientData();
    formData.set(randomData);
    
    // Update form fields
    setTimeout(() => populateFormFields(randomData), 100);
  },
  
  'click .tabs a'(event) {
    event.preventDefault();
    const tab = event.currentTarget.getAttribute('data-tab');
    activeTab.set(tab);
  },
  
  'submit #clientForm'(event) {
    event.preventDefault();
    
    const formDataObj = {};
    const formElements = event.target.elements;
    
    // Collect form data
    for (let i = 0; i < formElements.length; i++) {
      const element = formElements[i];
      if (element.name) {
        const value = getElementValue(element);
        if (value !== null) {
          setNestedProperty(formDataObj, element.name, value);
        }
      }
    }
    
    // Validate required fields
    const validation = validateClientData(formDataObj);
    if (!validation.isValid) {
      formError.set(validation.message);
      return;
    }
    
    // Save client data
    const client = editingClient.get();
    const isNewClient = !client;
    
    if (isNewClient) {
      // For new clients, create Kintsugi organization and API key first
      console.log('🔍 Form Data Debug:', JSON.stringify(formDataObj.kintsugiConfigurations, null, 2));
      // Convert environment selection to boolean (default to development/true)
      const environment = formDataObj.kintsugiConfigurations?.environment || 'development';
      console.log('🔍 Environment selected:', environment);
      const useDevelopmentEnvironment = environment === 'development';
      const businessName = formDataObj.businessLegalEntity;
      
      console.log('🔍 useDevelopmentEnvironment value:', useDevelopmentEnvironment);
      console.log('Creating new client with Kintsugi integration...');
      
      // Initialize creation steps
      initializeCreationSteps();
      formError.set(''); // Clear any existing errors
      
      // Disable form during creation
      document.querySelector('#clientForm')?.classList.add('form-disabled');
      
      // Step 1: Create organization
      updateStepStatus(1, 'active');
      Meteor.call('kintsugi.createOrganization', businessName, useDevelopmentEnvironment, (orgError, orgResult) => {
        if (orgError) {
          updateStepStatus(1, 'error', 'Error creating Kintsugi organization: ' + orgError.message);
          document.querySelector('#clientForm')?.classList.remove('form-disabled');
          return;
        }
        
        updateStepStatus(1, 'completed');
        console.log('Organization created:', orgResult.organizationId);
        
        // Update business name if it was incremented during retry
        if (orgResult.finalBusinessName && orgResult.finalBusinessName !== businessName) {
          console.log(`Business name updated from "${businessName}" to "${orgResult.finalBusinessName}"`);
          formDataObj.businessLegalEntity = orgResult.finalBusinessName;
        }
        
        // Step 2: Create API key for the organization
        updateStepStatus(2, 'active');
        Meteor.call('kintsugi.createApiKey', orgResult.organizationId, useDevelopmentEnvironment, (keyError, keyResult) => {
          if (keyError) {
            updateStepStatus(2, 'error', 'Error creating Kintsugi API key: ' + keyError.message);
            document.querySelector('#clientForm')?.classList.remove('form-disabled');
            return;
          }
          
          updateStepStatus(2, 'completed');
          console.log('API key created:', keyResult.apiKeyToken);
          
          // Step 3: Add the organization ID and API key to client data
          updateStepStatus(3, 'active');
          formDataObj.kintsugiConfigurations = {
            ...formDataObj.kintsugiConfigurations,
            organizationId: orgResult.organizationId,
            apiKey: keyResult.apiKeyToken
          };
          
          formError.set('Saving client...');
          
          // Step 3: Save client with Kintsugi configuration
          Meteor.call('clients.insert', formDataObj, (clientError, clientResult) => {
            if (clientError) {
              updateStepStatus(3, 'error', 'Error saving client: ' + clientError.message);
              document.querySelector('#clientForm')?.classList.remove('form-disabled');
            } else {
              updateStepStatus(3, 'completed');
              console.log('✅ Client created successfully with Kintsugi integration');
              
              showRetryButton.set(false);
              
              // Use the complete client data for API calls
              const completeClientData = formDataObj;
              
              // Sequential API calls with error handling
              const apiCalls = [
                { name: 'Business Details', method: 'kintsugi.setBusinessDetails' },
                { name: 'Business Address', method: 'kintsugi.setBusinessAddress' },
                { name: 'Business Information', method: 'kintsugi.setBusinessInformation' },
                { name: 'Business Contact', method: 'kintsugi.setBusinessContact' },
                { name: 'Business Owners', method: 'kintsugi.setBusinessOwners' },
                { name: 'Bank Details', method: 'kintsugi.setBankDetails' },
                { name: 'Physical Nexus', method: 'kintsugi.createPhysicalNexus' },
                { name: 'Economic Nexus Registrations', method: 'kintsugi.createEconomicNexusRegistrations' }
              ];
              
              let currentCallIndex = 0;
              
              const executeNextCall = () => {
                if (currentCallIndex >= apiCalls.length) {
                  // All calls completed successfully
                  console.log('✅ All Kintsugi organization details set successfully');
                  setAllStepsCompleted(); // Set all steps as completed and show completion message
                  formError.set('');
                  showRetryButton.set(false);
                  // Don't automatically navigate - let user use "Return to Dashboard" button
                  return;
                }
                
                const currentCall = apiCalls[currentCallIndex];
                const stepNumber = currentCallIndex + 4; // Offset by 3 for org, key, save steps
                updateStepStatus(stepNumber, 'active');
                showRetryButton.set(false);
                
                Meteor.call(currentCall.method, completeClientData, (error, result) => {
                  if (error) {
                    console.error(`❌ ${currentCall.name} failed:`, error);
                    updateStepStatus(stepNumber, 'error', `Error setting ${currentCall.name}: ${error.message}`);
                    showRetryButton.set(true);
                    
                    // Store retry context for retry functionality
                    window.retryContext = {
                      apiCalls,
                      currentCallIndex,
                      completeClientData,
                      executeNextCall
                    };
                    return;
                  }
                  
                  console.log(`✅ ${currentCall.name} completed successfully`);
                  updateStepStatus(stepNumber, 'completed');
                  
                  // Special handling for Economic Nexus Registrations (step 11) which also creates products
                  if (currentCall.method === 'kintsugi.createEconomicNexusRegistrations' && result.productCreation) {
                    console.log('📦 Product creation results:', result.productCreation);
                    
                    // Show step 12: Product Creation
                    updateStepStatus(12, 'active');
                    
                    setTimeout(() => {
                      if (result.productCreation.success) {
                        console.log(`✅ Created ${result.productCreation.productsCreated} products`);
                        updateStepStatus(12, 'completed');
                      } else {
                        console.log(`⚠️ Product creation had issues: ${result.productCreation.productsFailed} failed`);
                        updateStepStatus(12, 'completed'); // Still mark as completed even if some failed
                      }
                      
                      // Now complete the entire process
                      setAllStepsCompleted();
                    }, 1000); // Small delay to show the step transition
                    
                    return; // Don't continue with executeNextCall since this is the last step
                  }
                  
                  currentCallIndex++;
                  executeNextCall();
                });
              };
              
              // Start the sequential API calls
              executeNextCall();
            }
          });
        });
      });
    } else {
      // For existing clients, update and sync with Kintsugi
      Meteor.call('clients.update', client._id, formDataObj, (error, result) => {
        if (error) {
          formError.set('Error saving client: ' + error.message);
        } else {
          console.log('✅ Client updated successfully');
          
          // If client has Kintsugi configuration, update organization details
          if (formDataObj.kintsugiConfigurations?.organizationId && formDataObj.kintsugiConfigurations?.apiKey) {
            formError.set('Updating Kintsugi organization details...');
            showRetryButton.set(false);
            
            // Use the complete client data for API calls
            const completeClientData = formDataObj;
            
            // Sequential API calls with error handling (same as create)
            const apiCalls = [
              { name: 'Business Details', method: 'kintsugi.setBusinessDetails' },
              { name: 'Business Address', method: 'kintsugi.setBusinessAddress' },
              { name: 'Business Information', method: 'kintsugi.setBusinessInformation' },
              { name: 'Business Contact', method: 'kintsugi.setBusinessContact' },
              { name: 'Business Owners', method: 'kintsugi.setBusinessOwners' },
              { name: 'Bank Details', method: 'kintsugi.setBankDetails' },
              { name: 'Physical Nexus', method: 'kintsugi.createPhysicalNexus' },
              { name: 'Economic Nexus Registrations', method: 'kintsugi.createEconomicNexusRegistrations' }
            ];
            
            let currentCallIndex = 0;
            
            const executeNextCall = () => {
              if (currentCallIndex >= apiCalls.length) {
                // All calls completed successfully
                console.log('✅ All Kintsugi organization details updated successfully');
                formError.set('');
                showRetryButton.set(false);
                showClientForm.set(false);
                editingClient.set(null);
                formData.set({});
                return;
              }
              
              const currentCall = apiCalls[currentCallIndex];
              formError.set(`Updating ${currentCall.name}...`);
              showRetryButton.set(false);
              
              Meteor.call(currentCall.method, completeClientData, (error, result) => {
                if (error) {
                  console.error(`❌ ${currentCall.name} update failed:`, error);
                  formError.set(`Error updating ${currentCall.name}: ${error.message}`);
                  showRetryButton.set(true);
                  
                  // Store retry context for retry functionality
                  window.retryContext = {
                    apiCalls,
                    currentCallIndex,
                    completeClientData,
                    executeNextCall
                  };
                  return;
                }
                
                console.log(`✅ ${currentCall.name} updated successfully`);
                currentCallIndex++;
                executeNextCall();
              });
            };
            
            // Start the sequential API calls
            executeNextCall();
          } else {
            // No Kintsugi configuration, just finish normally
            showClientForm.set(false);
            editingClient.set(null);
            formData.set({});
            formError.set('');
          }
        }
      });
    }
  }
});

// Client Form Template
Template.clientForm.onRendered(function() {
  // Apply theme to form
  applyTheme(currentTheme);
  
  // Populate form fields if editing a client
  const client = editingClient.get();
  if (client) {
    setTimeout(() => {
      populateFormFields(client);
    }, 100);
  }
});

// Global retry function for Kintsugi API calls
window.retryKintsugiCall = function(fromIndex) {
  if (!window.retryContext) {
    console.error('No retry context available');
    return;
  }
  
  const { apiCalls, completeClientData, executeNextCall } = window.retryContext;
  
  // Clear retry button and resume from the failed call
  showRetryButton.set(false);
  window.retryContext.currentCallIndex = fromIndex;
  executeNextCall();
};

// Helper functions
function getElementValue(element) {
  if (element.type === 'checkbox') {
    return element.checked;
  } else if (element.type === 'radio') {
    return element.checked ? element.value : null;
  } else if (element.type === 'number') {
    return parseFloat(element.value) || 0;
  } else if (element.type === 'date') {
    return element.value ? new Date(element.value) : null;
  } else if (element.name === 'responsibleParty.isUSCitizen') {
    return element.value === 'true';
  }
  return element.value;
}

function setNestedProperty(obj, path, value) {
  const keys = path.split('.');
  let current = obj;
  
  for (let i = 0; i < keys.length - 1; i++) {
    if (!(keys[i] in current)) {
      current[keys[i]] = {};
    }
    current = current[keys[i]];
  }
  
  current[keys[keys.length - 1]] = value;
}

function populateFormFields(data) {
  const form = document.getElementById('clientForm');
  if (!form) return;
  
  // Populate all form fields with data
  Object.keys(data).forEach(key => {
    populateField(form, key, data[key]);
  });
}

function populateField(form, path, value) {
  if (typeof value === 'object' && value !== null && !(value instanceof Date)) {
    Object.keys(value).forEach(subKey => {
      populateField(form, `${path}.${subKey}`, value[subKey]);
    });
  } else {
    const element = form.querySelector(`[name="${path}"]`);
    if (element) {
      if (element.type === 'checkbox') {
        element.checked = !!value;
      } else if (element.type === 'radio') {
        // For radio buttons, find all with the same name and check the matching one
        const radioButtons = form.querySelectorAll(`[name="${path}"]`);
        radioButtons.forEach(radio => {
          radio.checked = radio.value === value;
        });
      } else if (element.type === 'date' && value instanceof Date) {
        element.value = value.toISOString().split('T')[0];
      } else if (path === 'responsibleParty.isUSCitizen') {
        element.value = value ? 'true' : 'false';
      } else {
        element.value = value || '';
      }
    }
  }
}

// Creation Steps Management
function initializeCreationSteps() {
  const steps = [
    { stepNumber: 1, title: 'Create Kintsugi Organization', status: 'pending' },
    { stepNumber: 2, title: 'Generate API Key', status: 'pending' },
    { stepNumber: 3, title: 'Save Client Data', status: 'pending' },
    { stepNumber: 4, title: 'Set Business Details', status: 'pending' },
    { stepNumber: 5, title: 'Set Business Address', status: 'pending' },
    { stepNumber: 6, title: 'Set Business Information', status: 'pending' },
    { stepNumber: 7, title: 'Set Business Contact', status: 'pending' },
    { stepNumber: 8, title: 'Set Business Owners', status: 'pending' },
    { stepNumber: 9, title: 'Set Bank Details', status: 'pending' },
    { stepNumber: 10, title: 'Create Physical Nexus', status: 'pending' },
    { stepNumber: 11, title: 'Create Economic Nexus Registrations', status: 'pending' },
    { stepNumber: 12, title: 'Create Product Catalog', status: 'pending' }
  ];
  creationSteps.set(steps);
  completionStatus.set(false);
}

function updateStepStatus(stepNumber, status, errorMessage = null) {
  const steps = creationSteps.get();
  const stepIndex = steps.findIndex(step => step.stepNumber === stepNumber);
  if (stepIndex !== -1) {
    steps[stepIndex].status = status;
    if (errorMessage) {
      steps[stepIndex].errorMessage = errorMessage;
      steps[stepIndex].showRetry = true;
    } else {
      delete steps[stepIndex].errorMessage;
      delete steps[stepIndex].showRetry;
    }
    creationSteps.set([...steps]);
  }
}

function setAllStepsCompleted() {
  const steps = creationSteps.get();
  steps.forEach(step => {
    step.status = 'completed';
    delete step.errorMessage;
    delete step.showRetry;
  });
  creationSteps.set([...steps]);
  completionStatus.set(true);
  
  // Disable form
  document.querySelector('#clientForm')?.classList.add('form-disabled');
}

function validateClientData(data) {
  const required = [
    'businessFEIN',
    'businessLegalEntity', 
    'stateOfIncorporation',
    'dateOfIncorporation',
    'stateBusinessEntityId',
    'businessAddress.street',
    'businessAddress.city', 
    'businessAddress.state',
    'businessAddress.zipCode',
    'businessStructure',
    'naiscCode',
    'standardIndustryCode',
    'businessActivitiesDescription',
    'accountingMethod',
    'fiscalYearEndDate',
    'contactParty.name',
    'contactParty.title',
    'contactParty.email',
    'contactParty.phoneNumber',
    'contactParty.dateOfBirth',
    'contactParty.ssn',
    'contactParty.driverLicenseOrPassport',
    'kintsugiConfigurations.economicNexusStates',
    'bankAccount.bankName',
    'bankAccount.accountHolderName',
    'bankAccount.accountType',
    'bankAccount.routing',
    'bankAccount.accountNumber',
    'responsibleParty.name',
    'responsibleParty.title',
    'responsibleParty.ownershipPercentage',
    'responsibleParty.email',
    'responsibleParty.phoneNumber',
    'responsibleParty.address.street',
    'responsibleParty.address.city',
    'responsibleParty.address.state',
    'responsibleParty.address.zipCode',
    'responsibleParty.dateOfBirth',
    'responsibleParty.ssn',
    'responsibleParty.driverLicenseOrPassport'
  ];
  
  for (const field of required) {
    const value = getNestedProperty(data, field);
    if (!value && value !== false && value !== 0) {
      return {
        isValid: false,
        message: `${field.replace(/\./g, ' ').replace(/([A-Z])/g, ' $1')} is required`
      };
    }
  }
  
  // Email validation
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(data.contactParty?.email)) {
    return { isValid: false, message: 'Contact email is invalid' };
  }
  if (!emailRegex.test(data.responsibleParty?.email)) {
    return { isValid: false, message: 'Responsible party email is invalid' };
  }
  
  // Routing number validation
  if (data.bankAccount?.routing && data.bankAccount.routing.length !== 9) {
    return { isValid: false, message: 'Routing number must be 9 digits' };
  }
  
  return { isValid: true };
}

function getNestedProperty(obj, path) {
  return path.split('.').reduce((current, key) => current?.[key], obj);
}

// Theme Management Functions
function toggleTheme() {
  currentTheme = currentTheme === 'dark' ? 'light' : 'dark';
  applyTheme(currentTheme);
  localStorage.setItem('theme', currentTheme);
}

function applyTheme(theme) {
  const htmlElement = document.documentElement;
  
  if (theme === 'light') {
    htmlElement.setAttribute('data-theme', 'light');
  } else {
    htmlElement.removeAttribute('data-theme');
  }
  
  currentTheme = theme;
  updateThemeToggleIcon();
  updateLogo();
}

function updateThemeToggleIcon() {
  const themeToggle = document.querySelector('.theme-toggle .theme-icon i');
  
  if (themeToggle) {
    if (currentTheme === 'dark') {
      themeToggle.className = 'fas fa-sun'; // Show sun icon in dark mode (to switch to light)
    } else {
      themeToggle.className = 'fas fa-moon'; // Show moon icon in light mode (to switch to dark)
    }
  }
}

function updateLogo() {
  const logo = document.getElementById('navbar-logo');
  
  if (logo) {
    if (currentTheme === 'light') {
      logo.src = '/kintsugi-logo-black-text.svg'; // Black logo for light theme
    } else {
      logo.src = '/kintsugi-logo-white-text.svg'; // White logo for dark theme
    }
  }
}

// Client Dashboard Data Loading Functions
window.loadClientDashboardData = function loadClientDashboardData(client) {
  console.log('🔍 Loading dashboard data for client:', client);
  console.log('🔍 Kintsugi config:', client.kintsugiConfigurations);
  
  if (!client.kintsugiConfigurations?.organizationId || !client.kintsugiConfigurations?.apiKey) {
    console.log('❌ Missing Kintsugi configuration - cannot load data');
    console.log('❌ Organization ID:', client.kintsugiConfigurations?.organizationId);
    console.log('❌ API Key:', client.kintsugiConfigurations?.apiKey ? 'Present' : 'Missing');
    return; // Can't load data without proper configuration
  }
  
  console.log('✅ Kintsugi configuration found - loading data');
  loadCurrentFilings(client);
  loadPastFilings(client);
  loadTransactions(client);
  loadRegistrations(client);
}

function loadCurrentFilings(client) {
  loadingCurrentFilings.set(true);
  
  const currentDate = new Date();
  const isCurrentMonth = showCurrentMonth.get();
  
  let startDate, endDate;
  
  if (isCurrentMonth) {
    // Search from January 2025 to current month to capture all available filings
    startDate = new Date(2025, 0, 1); // January 1, 2025
    endDate = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0);
  } else {
    startDate = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1);
    endDate = new Date(currentDate.getFullYear(), currentDate.getMonth() + 2, 0);
  }
  
  // Determine environment - check new format first, fallback to old format for backward compatibility
  let useDevelopmentEnvironment = false;
  if (client.kintsugiConfigurations.environment) {
    useDevelopmentEnvironment = client.kintsugiConfigurations.environment === 'development';
  } else if (client.kintsugiConfigurations.useDevelopmentEnvironment !== undefined) {
    useDevelopmentEnvironment = client.kintsugiConfigurations.useDevelopmentEnvironment;
  }
  
  // Log API call
  Meteor.call('logs.kintsugiApiCall', {
    client: client,
    apiCall: 'kintsugi.getFilings',
    purpose: isCurrentMonth ? 'Load current month filings' : 'Load next month filings',
    parameters: {
      organizationId: client.kintsugiConfigurations.organizationId,
      startDate: startDate.toISOString().split('T')[0],
      endDate: endDate.toISOString().split('T')[0],
      useDevelopmentEnvironment: useDevelopmentEnvironment
    }
  });
  
  Meteor.call('kintsugi.getFilings', {
    organizationId: client.kintsugiConfigurations.organizationId,
    apiKey: client.kintsugiConfigurations.apiKey,
    startDate: startDate.toISOString().split('T')[0],
    endDate: endDate.toISOString().split('T')[0],
    useDevelopmentEnvironment: useDevelopmentEnvironment
  }, (error, result) => {
    loadingCurrentFilings.set(false);
    
    if (error) {
      console.error('Error loading current filings:', error);
      apiError.set(`Unable to fetch ${isCurrentMonth ? 'current' : 'next'} month's filings: ${error.message}`);
      currentFilingsData.set([]);
    } else {
      // Process and store the filings data
      console.log('Current filings loaded:', result);
      
      // Filter current month filings to only show those due on the last day of previous month
      const currentDate = new Date();
      const lastDayPrevMonth = new Date(currentDate.getFullYear(), currentDate.getMonth(), 0);
      const lastDayPrevMonthStr = lastDayPrevMonth.toISOString().split('T')[0];
      
      const filteredFilings = (result.data || []).filter(filing => {
        return filing.endDate === lastDayPrevMonthStr;
      });
      
      // TEMPORARY: If no filings match, show first 5 for testing
      if (filteredFilings.length === 0 && result.data && result.data.length > 0) {
        console.log('No filings match filter criteria, showing first 5 for testing');
        currentFilingsData.set(result.data.slice(0, 5));
      } else {
        currentFilingsData.set(filteredFilings);
      }
    }
  });
}

function loadPastFilings(client) {
  loadingPastFilings.set(true);
  
  const currentDate = new Date();
  const startDate = new Date(currentDate.getFullYear() - 2, 0, 1); // 2 years ago
  const endDate = new Date(currentDate.getFullYear(), currentDate.getMonth(), 0); // End of last month
  
  // Determine environment - check new format first, fallback to old format for backward compatibility
  let useDevelopmentEnvironment = false;
  if (client.kintsugiConfigurations.environment) {
    useDevelopmentEnvironment = client.kintsugiConfigurations.environment === 'development';
  } else if (client.kintsugiConfigurations.useDevelopmentEnvironment !== undefined) {
    useDevelopmentEnvironment = client.kintsugiConfigurations.useDevelopmentEnvironment;
  }
  
  // Log API call
  Meteor.call('logs.kintsugiApiCall', {
    client: client,
    apiCall: 'kintsugi.getFilings',
    purpose: 'Load past filings',
    parameters: {
      organizationId: client.kintsugiConfigurations.organizationId,
      startDate: startDate.toISOString().split('T')[0],
      endDate: endDate.toISOString().split('T')[0],
      useDevelopmentEnvironment: useDevelopmentEnvironment
    }
  });
  
  Meteor.call('kintsugi.getFilings', {
    organizationId: client.kintsugiConfigurations.organizationId,
    apiKey: client.kintsugiConfigurations.apiKey,
    startDate: startDate.toISOString().split('T')[0],
    endDate: endDate.toISOString().split('T')[0],
    useDevelopmentEnvironment: useDevelopmentEnvironment
  }, (error, result) => {
    loadingPastFilings.set(false);
    
    if (error) {
      console.error('Error loading past filings:', error);
      apiError.set(`Unable to fetch past filings: ${error.message}`);
      pastFilingsData.set([]);
    } else {
      // Process and store the filings data
      console.log('Past filings loaded:', result);
      pastFilingsData.set(result.data || []);
    }
  });
}

function loadTransactions(client) {
  loadingTransactions.set(true);
  
  const currentDate = new Date();
  const startDate = new Date(currentDate.getFullYear(), currentDate.getMonth() - 3, 1); // Last 3 months
  const endDate = new Date();
  
  // Determine environment - check new format first, fallback to old format for backward compatibility
  let useDevelopmentEnvironment = false;
  if (client.kintsugiConfigurations.environment) {
    useDevelopmentEnvironment = client.kintsugiConfigurations.environment === 'development';
  } else if (client.kintsugiConfigurations.useDevelopmentEnvironment !== undefined) {
    useDevelopmentEnvironment = client.kintsugiConfigurations.useDevelopmentEnvironment;
  }
  
  // Log API call
  Meteor.call('logs.kintsugiApiCall', {
    client: client,
    apiCall: 'kintsugi.getTransactions',
    purpose: 'Load transactions',
    parameters: {
      organizationId: client.kintsugiConfigurations.organizationId,
      startDate: startDate.toISOString().split('T')[0],
      endDate: endDate.toISOString().split('T')[0],
      useDevelopmentEnvironment: useDevelopmentEnvironment
    }
  });
  
  Meteor.call('kintsugi.getTransactions', {
    organizationId: client.kintsugiConfigurations.organizationId,
    apiKey: client.kintsugiConfigurations.apiKey,
    startDate: startDate.toISOString().split('T')[0],
    endDate: endDate.toISOString().split('T')[0],
    useDevelopmentEnvironment: useDevelopmentEnvironment
  }, (error, result) => {
    loadingTransactions.set(false);
    
    if (error) {
      console.error('Error loading transactions:', error);
      apiError.set(`Unable to fetch transactions: ${error.message}`);
      transactionsData.set([]);
    } else {
      // Process and store the transactions data
      console.log('Transactions loaded:', result);
      transactionsData.set(result.data || []);
    }
  });
}

function loadRegistrations(client, page = 1, pageSize = 10) {
  loadingRegistrations.set(true);
  registrationsError.set('');
  
  // Log API call
  Meteor.call('logs.kintsugiApiCall', {
    client: client,
    apiCall: 'kintsugi.getClientRegistrations',
    purpose: 'Load client registrations',
    parameters: {
      clientId: client._id,
      page: page,
      pageSize: pageSize
    }
  });
  
  Meteor.call('kintsugi.getClientRegistrations', client, page, pageSize, (error, result) => {
    loadingRegistrations.set(false);
    
    if (error) {
      console.error('Error loading registrations:', error);
      registrationsError.set(`Unable to fetch registrations: ${error.message}`);
      registrationsData.set([]);
    } else {
      // Process and store the registrations data
      console.log('Registrations loaded:', result);
      registrationsData.set(result.registrations || []);
      registrationsPagination.set(result.pagination || { page: 1, pageSize: 10, total: 0, totalPages: 0 });
    }
  });
}

// Dashboard Navigation Functions
function initializeDashboardNavigation() {
  console.log('Initializing dashboard navigation...');
  
  // Smooth scrolling for navigation links
  document.addEventListener('click', (e) => {
    if (e.target.closest('.nav-link')) {
      e.preventDefault();
      const link = e.target.closest('.nav-link');
      const targetId = link.getAttribute('href').substring(1);
      const targetElement = document.getElementById(targetId);
      
      console.log('Navigation link clicked:', targetId, 'Element found:', !!targetElement);
      
      if (targetElement) {
        targetElement.scrollIntoView({
          behavior: 'smooth',
          block: 'start'
        });
        
        // Update active state
        document.querySelectorAll('.nav-link').forEach(navLink => {
          navLink.classList.remove('is-active');
        });
        link.classList.add('is-active');
      }
    }
  });

  // Intersection Observer for highlighting active section
  const observerOptions = {
    root: null,
    rootMargin: '-20% 0px -70% 0px',
    threshold: 0
  };

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const sectionId = entry.target.id;
        const navLink = document.querySelector(`[href="#${sectionId}"]`);
        
        if (navLink) {
          document.querySelectorAll('.nav-link').forEach(link => {
            link.classList.remove('is-active');
          });
          navLink.classList.add('is-active');
        }
      }
    });
  }, observerOptions);

  // Observe all dashboard sections
  const sections = ['notifications', 'current-filings', 'past-filings', 'transactions'];
  sections.forEach(sectionId => {
    const section = document.getElementById(sectionId);
    if (section) {
      observer.observe(section);
    } else {
    }
  });
}

// Shopping Cart Events
Template.shoppingCartModal.events({
  'click .shopping-cart-close'() {
    showShoppingCart.set(false);
    // Restore body scrolling when modal is closed
    document.body.style.overflow = '';
  },
  
  'click .proceed-to-checkout-btn'() {
    shoppingCartStep.set('checkout');
  },
  
  'click .back-to-products-btn'() {
    shoppingCartStep.set('products');
  },
  
  'click .use-random-nexus-btn'() {
    // Get current client and their nexus states
    const client = selectedClient.get();
    const registrations = registrationsData.get();
    
    console.log('🔍 Debug info for random nexus state:');
    console.log('  Client:', client);
    console.log('  Registrations:', registrations);
    
    if (!client || !registrations || registrations.length === 0) {
      alert('No nexus states found for this client. Please ensure the client has registrations.');
      return;
    }
    
    // Extract unique states from registrations (use state_code field)
    const nexusStates = [...new Set(registrations.map(reg => reg.state_code))].filter(Boolean);
    
    console.log('  Nexus states found:', nexusStates);
    
    if (nexusStates.length === 0) {
      alert('No nexus states found in client registrations.');
      return;
    }
    
    // Randomly select a nexus state
    const randomState = nexusStates[Math.floor(Math.random() * nexusStates.length)];
    
    console.log('  Random state selected:', randomState);
    
    // Find corresponding address from STATE_ADDRESSES
    const stateAddress = STATE_ADDRESSES.find(addr => addr.state === randomState);
    
    if (!stateAddress) {
      alert(`No sample address found for state: ${randomState}`);
      return;
    }
    
    // Update the checkout form fields
    const form = document.querySelector('.checkout-form');
    if (form) {
      form.querySelector('input[name="street1"]').value = stateAddress.street_1;
      form.querySelector('input[name="street2"]').value = stateAddress.street_2 || '';
      form.querySelector('input[name="city"]').value = stateAddress.city;
      form.querySelector('select[name="state"]').value = stateAddress.state;
      form.querySelector('input[name="zipCode"]').value = stateAddress.postal_code;
      // Country field is readonly and already set to US
      
      // Trigger change events to update reactive variables
      form.querySelector('select[name="state"]').dispatchEvent(new Event('change'));
    }
    
    console.log(`🎲 Random nexus state selected: ${randomState}`, stateAddress);
  },
  
  'click .confirm-cart-btn'() {
    // Collect form data
    const form = document.querySelector('.checkout-form');
    const formData = new FormData(form);
    const address = {
      street1: formData.get('street1'),
      street2: formData.get('street2'),
      city: formData.get('city'),
      state: formData.get('state'),
      zipCode: formData.get('zipCode'),
      country: formData.get('country')
    };
    
    checkoutData.set({ address });
    
    // Calculate tax
    shoppingCartStep.set('calculation');
    calculateTax();
  },
  
  'click .view-calculation-data-btn'() {
    showCalculationData.set(true);
  },
  
  'click .back-to-cart-btn'() {
    showCalculationData.set(false);
  },
  
  'click .submit-transaction-btn'() {
    submitTransaction();
  },
  
  'click .view-transaction-data-btn'() {
    showTransactionData.set(true);
  },
  
  'click .back-to-success-btn'() {
    showTransactionData.set(false);
  }
});

Template.productSelection.events({
  'click .add-to-cart-btn'(event) {
    const productId = event.currentTarget.getAttribute('data-product-id');
    const product = SAMPLE_DATA.products.find(p => p.id === productId);
    
    if (product) {
      const cart = cartItems.get();
      const existingItem = cart.find(item => item.id === productId);
      
      if (existingItem) {
        existingItem.quantity += 1;
      } else {
        cart.push({ ...product, quantity: 1 });
      }
      
      cartItems.set([...cart]);
    }
  },
  
  'click .remove-from-cart-btn'(event) {
    const productId = event.currentTarget.getAttribute('data-product-id');
    const cart = cartItems.get();
    const itemIndex = cart.findIndex(item => item.id === productId);
    
    if (itemIndex !== -1) {
      if (cart[itemIndex].quantity > 1) {
        cart[itemIndex].quantity -= 1;
      } else {
        cart.splice(itemIndex, 1);
      }
      cartItems.set([...cart]);
    }
  },
  
  'click .remove-item-btn'(event) {
    const productId = event.currentTarget.getAttribute('data-product-id');
    const cart = cartItems.get();
    const filteredCart = cart.filter(item => item.id !== productId);
    cartItems.set(filteredCart);
  }
});

// Helper functions for shopping cart
function calculateTax() {
  const client = selectedClient.get();
  const cart = cartItems.get();
  const checkout = checkoutData.get();
  
  if (!client || !cart.length) {
    console.error('Missing required data for tax calculation');
    return;
  }
  
  // Build transaction estimate request
  const transactionEstimate = {
    date: new Date(),
    external_id: `DEMO_ESTIMATE_${Date.now()}`,
    currency: 'USD',
    addresses: [{
      type: 'SHIP_TO',
      street_1: checkout.address.street1,
      street_2: checkout.address.street2,
      city: checkout.address.city,
      state: checkout.address.state,
      postal_code: checkout.address.zipCode,
      country: checkout.address.country
    }],
    transaction_items: cart.map((item, index) => ({
      external_product_id: item.id,
      date: new Date(),
      quantity: item.quantity,
      amount: item.price * item.quantity
    })),
    notes: `Demo checkout for ${client.businessLegalEntity}`,
  };
  
  // Store request data for display
  calculationRequestData.set(JSON.stringify(transactionEstimate, null, 2));
  
  // Call server method
  Meteor.call('kintsugi.calculateTax', client._id, transactionEstimate, (error, result) => {
    if (error) {
      console.error('Tax calculation error:', error);
      calculationResult.set({ error: error.message });
    } else {
      console.log('Tax calculation result:', result);
      calculationResult.set(result);
      calculationResponseData.set(JSON.stringify(result, null, 2));
    }
  });
}

function submitTransaction() {
  const client = selectedClient.get();
  const cart = cartItems.get();
  const checkout = checkoutData.get();
  const calculation = calculationResult.get();
  
  if (!client || !cart.length || !calculation) {
    console.error('Missing required data for transaction submission');
    return;
  }
  
  const subtotal = cart.reduce((total, item) => total + (item.price * item.quantity), 0);
  const taxAmount = parseFloat(calculation.total_tax_amount_calculated) || 0;
  const totalAmount = subtotal + taxAmount;
  
  // Build transaction request
  const transactionRequest = {
    organization_id: client.kintsugiConfigurations.organizationId,
    external_id: `DEMO_TXN_${Date.now()}`,
    date: new Date().toISOString(),
    type: 'SALE',
    total_amount: totalAmount,
    total_tax_amount_imported: taxAmount,
    taxable_amount: subtotal,
    subtotal: subtotal,
    tax_liability_source: 'CALCULATED',
    customer: {
      organization_id: client.kintsugiConfigurations.organizationId
    },
    addresses: [{
      type: 'SHIP_TO',
      street_1: checkout.address.street1,
      street_2: checkout.address.street2,
      city: checkout.address.city,
      state: checkout.address.state,
      postal_code: checkout.address.zipCode,
      country: checkout.address.country
    }],
    transaction_items: cart.map((item, index) => {
      const itemTax = calculation.transaction_items && calculation.transaction_items[index] 
        ? parseFloat(calculation.transaction_items[index].tax_amount) || 0 
        : 0;
      
      return {
        organization_id: client.kintsugiConfigurations.organizationId, // Required field
        external_product_id: item.id, // Required field - use product ID
        date: new Date().toISOString(),
        quantity: item.quantity,
        amount: item.price * item.quantity,
        tax_amount_calculated: itemTax,
        tax_amount_imported: itemTax
      };
    })
  };
  
  // Store request data for display
  transactionRequestData.set(JSON.stringify(transactionRequest, null, 2));
  
  // Call server method
  Meteor.call('kintsugi.createTransaction', client._id, transactionRequest, (error, result) => {
    if (error) {
      console.error('Transaction submission error:', error);
      transactionResult.set({ error: error.message });
    } else {
      console.log('Transaction submission result:', result);
      transactionResult.set(result);
      transactionResponseData.set(JSON.stringify(result, null, 2));
      shoppingCartStep.set('success');
    }
  });
}

// Import routes after variables are defined
import './routes.js';
