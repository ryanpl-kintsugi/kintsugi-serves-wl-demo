import { Mongo } from 'meteor/mongo';

// Clients Collection - Using simple Mongo collection without schema validation for demo
export const Clients = new Mongo.Collection('clients');

// Logs Collection - For historical logging
export const Logs = new Mongo.Collection('logs');

// Users Collection (using Meteor's built-in Meteor.users)
// No schema needed for basic demo authentication 