import { FlowRouter } from 'meteor/ostrio:flow-router-extra';
import { Clients } from '../lib/collections.js';

// Get global ReactiveVars (defined in main.js)
const selectedClient = () => window.selectedClient;
const showClientForm = () => window.showClientForm;
const showUserProfile = () => window.showUserProfile;
const showHistoricalLogs = () => window.showHistoricalLogs;
const showArchitecture = () => window.showArchitecture;

// Define application routes
FlowRouter.route('/', {
  name: 'dashboard',
  action() {
    // Reset any selected client when going to main dashboard
    selectedClient().set(null);
    showClientForm().set(false);
    showUserProfile().set(false);
    showHistoricalLogs().set(false);
    showArchitecture().set(false);
  }
});

FlowRouter.route('/client/:clientId', {
  name: 'clientDashboard', 
  action(params) {
    const { clientId } = params;
    
    // Reset other states
    showClientForm().set(false);
    showUserProfile().set(false);
    showHistoricalLogs().set(false);
    showArchitecture().set(false);
    
    // Find and set the selected client
    const client = Clients.findOne(clientId);
    if (client) {
      selectedClient().set(client);
      console.log('Route: Selected client:', client.businessLegalEntity);
      
      // Log client dashboard visit
      Meteor.call('logs.clientVisit', clientId, client.businessLegalEntity);
      
      // Load client dashboard data (need to import this function)
      if (window.loadClientDashboardData) {
        window.loadClientDashboardData(client);
      }
    } else {
      console.error('Route: Client not found for ID:', clientId);
      // Redirect to main dashboard if client not found
      FlowRouter.go('/');
    }
  }
});

FlowRouter.route('/client/:clientId/edit', {
  name: 'clientEdit',
  action(params) {
    const { clientId } = params;
    
    // Reset other states  
    showUserProfile().set(false);
    showHistoricalLogs().set(false);
    showArchitecture().set(false);
    
    // Find and set the selected client
    const client = Clients.findOne(clientId);
    if (client) {
      selectedClient().set(client);
      showClientForm().set(true);
      console.log('Route: Editing client:', client.businessLegalEntity);
    } else {
      console.error('Route: Client not found for edit, ID:', clientId);
      // Redirect to main dashboard if client not found
      FlowRouter.go('/');
    }
  }
});

FlowRouter.route('/create-client', {
  name: 'clientCreate',
  action() {
    selectedClient().set(null);
    showClientForm().set(true);
    showUserProfile().set(false);
    showHistoricalLogs().set(false);
    showArchitecture().set(false);
  }
});

FlowRouter.route('/logs', {
  name: 'historicalLogs',
  action() {
    selectedClient().set(null);
    showClientForm().set(false);
    showUserProfile().set(false);
    showHistoricalLogs().set(true);
    showArchitecture().set(false);
  }
});

FlowRouter.route('/profile', {
  name: 'userProfile',
  action() {
    selectedClient().set(null);
    showClientForm().set(false);
    showHistoricalLogs().set(false);
    showArchitecture().set(false);
    showUserProfile().set(true);
  }
});

FlowRouter.route('/architecture', {
  name: 'kintsugiArchitecture',
  action() {
    selectedClient().set(null);
    showClientForm().set(false);
    showUserProfile().set(false);
    showHistoricalLogs().set(false);
    showArchitecture().set(true);
  }
});

// Catch-all route for unmatched URLs
FlowRouter.notFound = {
  action() {
    console.log('Route not found, redirecting to dashboard');
    FlowRouter.go('/');
  }
};