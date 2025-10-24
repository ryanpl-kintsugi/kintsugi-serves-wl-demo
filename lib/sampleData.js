import { Random } from 'meteor/random';

// Sample data for random generation
export const SAMPLE_DATA = {
  businessNames: [
    'TechFlow Solutions LLC',
    'Mountain View Consulting',
    'Sunrise Digital Marketing',
    'Pacific Software Group',
    'Urban Design Studios',
    'Coastal Trading Company',
    'Midtown Analytics Corp',
    'Riverside Manufacturing',
    'Metro Financial Services',
    'Horizon Technology Partners'
  ],
  
  firstNames: [
    'John', 'Jane', 'Michael', 'Sarah', 'David', 'Lisa', 'Robert', 'Emily',
    'James', 'Ashley', 'Christopher', 'Jennifer', 'Daniel', 'Amanda', 'Matthew',
    'Jessica', 'Anthony', 'Melissa', 'Mark', 'Nicole'
  ],
  
  lastNames: [
    'Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Garcia', 'Miller', 'Davis',
    'Rodriguez', 'Martinez', 'Hernandez', 'Lopez', 'Gonzalez', 'Wilson', 'Anderson',
    'Thomas', 'Taylor', 'Moore', 'Jackson', 'Martin'
  ],
  
  jobTitles: [
    'CEO', 'President', 'CFO', 'CTO', 'VP of Operations', 'General Manager',
    'Managing Director', 'Operations Manager', 'Finance Director', 'Founder'
  ],
  
  states: [
    'AL', 'AK', 'AZ', 'AR', 'CA', 'CO', 'CT', 'DE', 'DC', 'FL', 'GA',
    'HI', 'ID', 'IL', 'IN', 'IA', 'KS', 'KY', 'LA', 'ME', 'MD',
    'MA', 'MI', 'MN', 'MS', 'MO', 'MT', 'NE', 'NV', 'NH', 'NJ',
    'NM', 'NY', 'NC', 'ND', 'OH', 'OK', 'OR', 'PA', 'PR', 'RI', 'SC',
    'SD', 'TN', 'TX', 'UT', 'VT', 'VA', 'WA', 'WV', 'WI', 'WY'
  ],

  stateNames: {
    'AL': 'Alabama', 'AK': 'Alaska', 'AZ': 'Arizona', 'AR': 'Arkansas', 'CA': 'California',
    'CO': 'Colorado', 'CT': 'Connecticut', 'DE': 'Delaware', 'DC': 'District of Columbia', 'FL': 'Florida',
    'GA': 'Georgia', 'HI': 'Hawaii', 'ID': 'Idaho', 'IL': 'Illinois', 'IN': 'Indiana',
    'IA': 'Iowa', 'KS': 'Kansas', 'KY': 'Kentucky', 'LA': 'Louisiana', 'ME': 'Maine',
    'MD': 'Maryland', 'MA': 'Massachusetts', 'MI': 'Michigan', 'MN': 'Minnesota', 'MS': 'Mississippi',
    'MO': 'Missouri', 'MT': 'Montana', 'NE': 'Nebraska', 'NV': 'Nevada', 'NH': 'New Hampshire',
    'NJ': 'New Jersey', 'NM': 'New Mexico', 'NY': 'New York', 'NC': 'North Carolina', 'ND': 'North Dakota',
    'OH': 'Ohio', 'OK': 'Oklahoma', 'OR': 'Oregon', 'PA': 'Pennsylvania', 'PR': 'Puerto Rico',
    'RI': 'Rhode Island', 'SC': 'South Carolina', 'SD': 'South Dakota', 'TN': 'Tennessee', 'TX': 'Texas',
    'UT': 'Utah', 'VT': 'Vermont', 'VA': 'Virginia', 'WA': 'Washington', 'WV': 'West Virginia',
    'WI': 'Wisconsin', 'WY': 'Wyoming'
  },
  
  cities: [
    'Springfield', 'Franklin', 'Georgetown', 'Clinton', 'Madison', 'Washington',
    'Arlington', 'Fairview', 'Salem', 'Oak Hill', 'Riverside', 'Brooklyn',
    'Manchester', 'Oxford', 'Bristol', 'Greenville', 'Chester', 'Milton',
    'Centerville', 'Lebanon'
  ],
  
  streets: [
    'Main Street', 'Church Street', 'High Street', 'Park Avenue', 'Oak Street',
    'Pine Street', 'Maple Avenue', 'Cedar Street', 'Elm Street', 'Washington Street',
    'First Street', 'Second Street', 'Third Street', 'Fourth Street', 'Fifth Street',
    'Market Street', 'Spring Street', 'Mill Street', 'Union Street', 'Court Street'
  ],
  
  businessStructures: [
    { value: 'LLC', label: 'LLC (Limited Liability Company)' },
    { value: 'C_CORPORATION', label: 'C Corporation' },
    { value: 'S_CORPORATION', label: 'S Corporation' },
    { value: 'CORPORATION', label: 'Corporation' },
    { value: 'GENERAL_PARTNERSHIP', label: 'General Partnership' },
    { value: 'LIMITED_PARTNERSHIP', label: 'Limited Partnership' },
    { value: 'LIMITED_LIABILITY_PARTNERSHIP', label: 'Limited Liability Partnership' },
    { value: 'SOLE_PROPRIETORSHIP', label: 'Sole Proprietorship' },
    { value: 'MULTI_MEMBER_LLC', label: 'Multi-Member LLC' },
    { value: 'SINGLE_MEMBER_LLC', label: 'Single-Member LLC' },
    { value: 'LLC_TAXED_AS_C_CORPORATION', label: 'LLC Taxed as C Corporation' },
    { value: 'LLC_TAXED_AS_S_CORPORATION', label: 'LLC Taxed as S Corporation' },
    { value: 'PROFESSIONAL_LLC', label: 'Professional LLC' },
    { value: 'HYBRID_LLC', label: 'Hybrid LLC' },
    { value: 'NONPROFIT', label: 'Nonprofit' },
    { value: 'COOPERATIVE_CO_OP', label: 'Cooperative (Co-op)' },
    { value: 'JOINT_VENTURE', label: 'Joint Venture' },
    { value: 'LIMITED_LIABILITY_LIMITED_PARTNERSHIP', label: 'Limited Liability Limited Partnership' }
  ],
  
  accountingMethods: ['Cash', 'Accrual'],
  
  bankAccountTypes: [
    'CHECKING', 'SAVINGS'
  ],
  
  bankNames: [
    'Chase Bank', 'Wells Fargo', 'Bank of America', 'Citibank', 'U.S. Bank',
    'PNC Bank', 'Capital One', 'TD Bank', 'Bank of the West', 'Fifth Third Bank',
    'KeyBank', 'Regions Bank', 'SunTrust Bank', 'BB&T', 'First National Bank'
  ],
  
  naiscCodes: [
    '111110', '111120', '111130', '111140', '111150', '111160', '111191', '111199',
    '111211', '111219', '111310', '111320', '111330', '111340', '111350', '111411',
    '111419', '111421', '111422', '111910'
  ],
  
  sicCodes: [
    '0111', '0112', '0115', '0116', '0119', '0131', '0132', '0133', '0134', '0139',
    '0161', '0162', '0171', '0172', '0173', '0174', '0175', '0179', '0181', '0182'
  ],
  
  products: [
    {
      id: 'monthly-subscription',
      name: 'Monthly Subscription',
      description: 'Premium monthly subscription service',
      price: 199.00,
      emoji: '📅',
      category: 'DIGITAL',
      subcategory: 'B2B SaaS'
    },
    {
      id: 'physical-widget',
      name: 'Physical Widget',
      description: 'A fully taxable physical widget',
      price: 129.00,
      emoji: '📅',
      category: 'PHYSICAL',
      subcategory: 'General Physical'
    },
    {
      id: 'support-contract',
      name: 'Monthly Support Contract',
      description: 'Dedicated monthly support and maintenance',
      price: 89.00,
      emoji: '🛠️',
      category: 'DIGITAL',
      subcategory: 'Custom Software Support - Optional - Updates/Upgrades Only'
    },
    {
      id: 'usage-fees-low',
      name: 'Usage Fees (Basic)',
      description: 'Basic tier usage fees',
      price: 15.00,
      emoji: '📊',
      category: 'DIGITAL',
      subcategory: 'Software B2B'
    },
    {
      id: 'usage-fees-mid',
      name: 'Usage Fees (Standard)',
      description: 'Standard tier usage fees',
      price: 35.00,
      emoji: '📈',
      category: 'DIGITAL',
      subcategory: 'Software B2B'
    },
    {
      id: 'usage-fees-high',
      name: 'Usage Fees (Premium)',
      description: 'Premium tier usage fees',
      price: 60.00,
      emoji: '🚀',
      category: 'DIGITAL',
      subcategory: 'Software B2B'
    },
    {
      id: 'api-access',
      name: 'API Access License',
      description: 'Extended API access and integrations',
      price: 75.00,
      emoji: '🔌',
      category: 'DIGITAL',
      subcategory: 'PaaS B2B'
    }
  ]
};

// Utility functions
export function randomChoice(array) {
  return array[Math.floor(Math.random() * array.length)];
}

export function randomNumber(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function randomDate(start, end) {
  return new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime()));
}

export function generateRandomFEIN() {
  return `${randomNumber(10, 99)}-${randomNumber(1000000, 9999999)}`;
}

export function generateRandomSSN() {
  return `${randomNumber(100, 999)}-${randomNumber(10, 99)}-${randomNumber(1000, 9999)}`;
}

export function generateRandomPhone() {
  return `(${randomNumber(200, 999)}) ${randomNumber(200, 999)}-${randomNumber(1000, 9999)}`;
}

export function generateRandomZip() {
  return String(randomNumber(10000, 99999));
}

export function generateRandomRoutingNumber() {
  return String(randomNumber(100000000, 999999999));
}

export function generateRandomAccountNumber() {
  return String(randomNumber(1000000000, 9999999999));
}

export function generateRandomEmail(firstName, lastName, businessName) {
  const domains = ['gmail.com', 'yahoo.com', 'company.com', 'business.net', 'outlook.com'];
  const username = `${firstName.toLowerCase()}.${lastName.toLowerCase()}`;
  return `${username}@${randomChoice(domains)}`;
}

export function generateRandomWebsite(businessName) {
  const tlds = ['.com', '.net', '.org', '.biz'];
  const cleanName = businessName.toLowerCase()
    .replace(/[^a-z0-9]/g, '')
    .substring(0, 15);
  return `https://www.${cleanName}${randomChoice(tlds)}`;
}

// Main function to generate random client data
export function generateRandomClientData() {
  const businessName = randomChoice(SAMPLE_DATA.businessNames);
  const contactFirstName = randomChoice(SAMPLE_DATA.firstNames);
  const contactLastName = randomChoice(SAMPLE_DATA.lastNames);
  const responsibleFirstName = randomChoice(SAMPLE_DATA.firstNames);
  const responsibleLastName = randomChoice(SAMPLE_DATA.lastNames);
  const state = randomChoice(SAMPLE_DATA.states);
  
  // Find the corresponding real address for the selected state
  const stateAddress = STATE_ADDRESSES.find(addr => addr.state === state);
  
  // If we have a real address for this state, use it; otherwise fallback to random generation
  let businessAddress;
  if (stateAddress) {
    businessAddress = {
      street: stateAddress.street_1,
      city: stateAddress.city,
      state: stateAddress.state,
      zipCode: stateAddress.postal_code
    };
  } else {
    // Fallback for states not in our address list
    const city = randomChoice(SAMPLE_DATA.cities);
    const street = randomChoice(SAMPLE_DATA.streets);
    businessAddress = {
      street: `${randomNumber(100, 9999)} ${street}`,
      city: city,
      state: state,
      zipCode: generateRandomZip()
    };
  }
  
  return {
    businessFEIN: generateRandomFEIN(),
    businessLegalEntity: `TEST ${businessName}`,
    businessDBA: Math.random() > 0.5 ? `${businessName} DBA` : '',
    stateOfIncorporation: state,
    dateOfIncorporation: randomDate(new Date(2000, 0, 1), new Date(2020, 11, 31)),
    stateBusinessEntityId: `ST${randomNumber(100000, 999999)}`,
    businessAddress: businessAddress,
    mailingAddress: (() => {
      const mailingState = randomChoice(SAMPLE_DATA.states);
      const mailingStateAddress = STATE_ADDRESSES.find(addr => addr.state === mailingState);
      
      if (mailingStateAddress) {
        return {
          street: mailingStateAddress.street_1,
          city: mailingStateAddress.city,
          state: mailingStateAddress.state,
          zipCode: mailingStateAddress.postal_code
        };
      } else {
        // Fallback for states not in our address list
        return {
          street: `${randomNumber(100, 9999)} ${randomChoice(SAMPLE_DATA.streets)}`,
          city: randomChoice(SAMPLE_DATA.cities),
          state: mailingState,
          zipCode: generateRandomZip()
        };
      }
    })(),
    websiteAddress: generateRandomWebsite(businessName),
    businessStructure: randomChoice(SAMPLE_DATA.businessStructures).value,
    naiscCode: randomChoice(SAMPLE_DATA.naiscCodes),
    standardIndustryCode: randomChoice(SAMPLE_DATA.sicCodes),
    businessActivitiesDescription: `${businessName} provides professional services and consulting to clients across various industries, focusing on delivering high-quality solutions and exceptional customer service.`,
    accountingMethod: randomChoice(SAMPLE_DATA.accountingMethods),
    fiscalYearEndDate: new Date(2024, 11, 31), // December 31st

    contactParty: {
      name: `${contactFirstName} ${contactLastName}`,
      title: randomChoice(SAMPLE_DATA.jobTitles),
      email: generateRandomEmail(contactFirstName, contactLastName, businessName),
      phoneNumber: generateRandomPhone(),
      dateOfBirth: randomDate(new Date(1950, 0, 1), new Date(1990, 11, 31)),
      ssn: generateRandomSSN(),
      driverLicenseOrPassport: `DL${randomNumber(10000000, 99999999)}`
    },

    bankAccount: {
      bankName: randomChoice(SAMPLE_DATA.bankNames),
      accountHolderName: businessName,
      accountType: randomChoice(SAMPLE_DATA.bankAccountTypes),
      routing: generateRandomRoutingNumber(),
      accountNumber: generateRandomAccountNumber()
    },

    responsibleParty: {
      name: `${responsibleFirstName} ${responsibleLastName}`,
      title: randomChoice(SAMPLE_DATA.jobTitles),
      ownershipPercentage: 100,
      email: generateRandomEmail(responsibleFirstName, responsibleLastName, businessName),
      phoneNumber: generateRandomPhone(),
      address: (() => {
        const responsibleState = randomChoice(SAMPLE_DATA.states);
        const responsibleStateAddress = STATE_ADDRESSES.find(addr => addr.state === responsibleState);
        
        if (responsibleStateAddress) {
          return {
            street: responsibleStateAddress.street_1,
            city: responsibleStateAddress.city,
            state: responsibleStateAddress.state,
            zipCode: responsibleStateAddress.postal_code
          };
        } else {
          // Fallback for states not in our address list
          return {
            street: `${randomNumber(100, 9999)} ${randomChoice(SAMPLE_DATA.streets)}`,
            city: randomChoice(SAMPLE_DATA.cities),
            state: responsibleState,
            zipCode: generateRandomZip()
          };
        }
      })(),
      dateOfBirth: randomDate(new Date(1950, 0, 1), new Date(1990, 11, 31)),
      isUSCitizen: Math.random() > 0.1, // 90% chance of US citizen
      ssn: generateRandomSSN(),
      driverLicenseOrPassport: `DL${randomNumber(10000000, 99999999)}`
    },

    kintsugiConfigurations: {
      organizationId: 'orgn_wrizAg3GT52H6',
      apiKey: 'ac8173395ac153432c69e9e388358dbbbe590b43fd6b1affb47cded6557684a332fe06ee5117d13c0e70000672eed985',
      enableSalesTaxCalculations: true,
      enableTransactionSync: true,
      economicNexusStates: 0, // Default to 0 economic nexus states
      environment: 'development' // Default to development environment
    }
  };
}

// Sample addresses for each state (from address_seed.json)
export const STATE_ADDRESSES = [
  {
    "type": "SHIP_TO",
    "street_1": "605 W 4th Ave",
    "street_2": null,
    "city": "Anchorage",
    "state": "AK",
    "postal_code": "99501",
    "country": "US"
  },
  {
    "type": "SHIP_TO",
    "street_1": "600 Dexter Ave",
    "street_2": null,
    "city": "Montgomery",
    "state": "AL",
    "postal_code": "36130",
    "country": "US"
  },
  {
    "type": "SHIP_TO",
    "street_1": "600 E Capitol Ave",
    "street_2": null,
    "city": "Little Rock",
    "state": "AR",
    "postal_code": "72202",
    "country": "US"
  },
  {
    "type": "SHIP_TO",
    "street_1": "400 W Congress St",
    "street_2": null,
    "city": "Tucson",
    "state": "AZ",
    "postal_code": "85701",
    "country": "US"
  },
  {
    "type": "SHIP_TO",
    "street_1": "801 I St",
    "street_2": null,
    "city": "Sacramento",
    "state": "CA",
    "postal_code": "95814",
    "country": "US"
  },
  {
    "type": "SHIP_TO",
    "street_1": "951 20th St",
    "street_2": null,
    "city": "Denver",
    "state": "CO",
    "postal_code": "80202",
    "country": "US"
  },
  {
    "type": "SHIP_TO",
    "street_1": "141 Weston St",
    "street_2": null,
    "city": "Hartford",
    "state": "CT",
    "postal_code": "06101",
    "country": "US"
  },
  {
    "type": "SHIP_TO",
    "street_1": "1600 Pennsylvania Avenue NW",
    "street_2": null,
    "city": "Washington",
    "state": "DC",
    "postal_code": "20500",
    "country": "US"
  },
  {
    "type": "SHIP_TO",
    "street_1": "820 N French St",
    "street_2": null,
    "city": "Wilmington",
    "state": "DE",
    "postal_code": "19801",
    "country": "US"
  },
  {
    "type": "SHIP_TO",
    "street_1": "2800 S Adams St",
    "street_2": null,
    "city": "Tallahassee",
    "state": "FL",
    "postal_code": "32301",
    "country": "US"
  },
  {
    "type": "SHIP_TO",
    "street_1": "451 College Ave",
    "street_2": null,
    "city": "Athens",
    "state": "GA",
    "postal_code": "30601",
    "country": "US"
  },
  {
    "type": "SHIP_TO",
    "street_1": "335 Merchant St",
    "street_2": null,
    "city": "Honolulu",
    "state": "HI",
    "postal_code": "96813",
    "country": "US"
  },
  {
    "type": "SHIP_TO",
    "street_1": "1165 2nd Ave",
    "street_2": null,
    "city": "Des Moines",
    "state": "IA",
    "postal_code": "50318",
    "country": "US"
  },
  {
    "type": "SHIP_TO",
    "street_1": "770 S 13th St",
    "street_2": null,
    "city": "Boise",
    "state": "ID",
    "postal_code": "83708",
    "country": "US"
  },
  {
    "type": "SHIP_TO",
    "street_1": "200 E Adams St",
    "street_2": null,
    "city": "Springfield",
    "state": "IL",
    "postal_code": "62701",
    "country": "US"
  },
  {
    "type": "SHIP_TO",
    "street_1": "456 N Meridian St",
    "street_2": null,
    "city": "Indianapolis",
    "state": "IN",
    "postal_code": "46204",
    "country": "US"
  },
  {
    "type": "SHIP_TO",
    "street_1": "424 S Kansas Ave",
    "street_2": null,
    "city": "Topeka",
    "state": "KS",
    "postal_code": "66603",
    "country": "US"
  },
  {
    "type": "SHIP_TO",
    "street_1": "301 W High St",
    "street_2": null,
    "city": "Frankfort",
    "state": "KY",
    "postal_code": "40601",
    "country": "US"
  },
  {
    "type": "SHIP_TO",
    "street_1": "1025 S Foster Dr",
    "street_2": null,
    "city": "Baton Rouge",
    "state": "LA",
    "postal_code": "70806",
    "country": "US"
  },
  {
    "type": "SHIP_TO",
    "street_1": "25 Dorchester Ave",
    "street_2": null,
    "city": "Boston",
    "state": "MA",
    "postal_code": "02205",
    "country": "US"
  },
  {
    "type": "SHIP_TO",
    "street_1": "900 E Fayette St Rm 118",
    "street_2": null,
    "city": "Baltimore",
    "state": "MD",
    "postal_code": "21233",
    "country": "US"
  },
  {
    "type": "SHIP_TO",
    "street_1": "145 Forest Ave",
    "street_2": null,
    "city": "Portland",
    "state": "ME",
    "postal_code": "04101",
    "country": "US"
  },
  {
    "type": "SHIP_TO",
    "street_1": "315 W Allegan St",
    "street_2": null,
    "city": "Lansing",
    "state": "MI",
    "postal_code": "48933",
    "country": "US"
  },
  {
    "type": "SHIP_TO",
    "street_1": "180 E Kellogg Blvd",
    "street_2": null,
    "city": "St Paul",
    "state": "MN",
    "postal_code": "55101",
    "country": "US"
  },
  {
    "type": "SHIP_TO",
    "street_1": "1720 Market St",
    "street_2": null,
    "city": "St Louis",
    "state": "MO",
    "postal_code": "63155",
    "country": "US"
  },
  {
    "type": "SHIP_TO",
    "street_1": "401 E South St",
    "street_2": null,
    "city": "Jackson",
    "state": "MS",
    "postal_code": "39201",
    "country": "US"
  },
  {
    "type": "SHIP_TO",
    "street_1": "31 W 6th Ave",
    "street_2": null,
    "city": "Helena",
    "state": "MT",
    "postal_code": "59601",
    "country": "US"
  },
  {
    "type": "SHIP_TO",
    "street_1": "310 New Bern Ave",
    "street_2": null,
    "city": "Raleigh",
    "state": "NC",
    "postal_code": "27601",
    "country": "US"
  },
  {
    "type": "SHIP_TO",
    "street_1": "300 E Broadway Ave",
    "street_2": null,
    "city": "Bismarck",
    "state": "ND",
    "postal_code": "58501",
    "country": "US"
  },
  {
    "type": "SHIP_TO",
    "street_1": "700 R St",
    "street_2": null,
    "city": "Lincoln",
    "state": "NE",
    "postal_code": "68501",
    "country": "US"
  },
  {
    "type": "SHIP_TO",
    "street_1": "133 Loudon Rd",
    "street_2": null,
    "city": "Concord",
    "state": "NH",
    "postal_code": "03301",
    "country": "US"
  },
  {
    "type": "SHIP_TO",
    "street_1": "20 S Montgomery St",
    "street_2": null,
    "city": "Trenton",
    "state": "NJ",
    "postal_code": "08611",
    "country": "US"
  },
  {
    "type": "SHIP_TO",
    "street_1": "201 E Marcy St",
    "street_2": null,
    "city": "Santa Fe",
    "state": "NM",
    "postal_code": "87501",
    "country": "US"
  },
  {
    "type": "SHIP_TO",
    "street_1": "2001 E Lincoln Way",
    "street_2": null,
    "city": "Carson City",
    "state": "NV",
    "postal_code": "89701",
    "country": "US"
  },
  {
    "type": "SHIP_TO",
    "street_1": "421 8th Ave",
    "street_2": null,
    "city": "New York",
    "state": "NY",
    "postal_code": "10199",
    "country": "US"
  },
  {
    "type": "SHIP_TO",
    "street_1": "200 N High St",
    "street_2": null,
    "city": "Columbus",
    "state": "OH",
    "postal_code": "43215",
    "country": "US"
  },
  {
    "type": "SHIP_TO",
    "street_1": "305 NW 5th St",
    "street_2": null,
    "city": "Oklahoma City",
    "state": "OK",
    "postal_code": "73102",
    "country": "US"
  },
  {
    "type": "SHIP_TO",
    "street_1": "1050 20th St SE",
    "street_2": null,
    "city": "Salem",
    "state": "OR",
    "postal_code": "97301",
    "country": "US"
  },
  {
    "type": "SHIP_TO",
    "street_1": "1425 Crooked Hill Rd",
    "street_2": null,
    "city": "Harrisburg",
    "state": "PA",
    "postal_code": "17110",
    "country": "US"
  },
  {
    "type": "SHIP_TO",
    "street_1": "24 Corliss St",
    "street_2": null,
    "city": "Providence",
    "state": "RI",
    "postal_code": "02904",
    "country": "US"
  },
  {
    "type": "SHIP_TO",
    "street_1": "1601 Assembly St",
    "street_2": null,
    "city": "Columbia",
    "state": "SC",
    "postal_code": "29201",
    "country": "US"
  },
  {
    "type": "SHIP_TO",
    "street_1": "1601 N Harrison Ave",
    "street_2": null,
    "city": "Pierre",
    "state": "SD",
    "postal_code": "57501",
    "country": "US"
  },
  {
    "type": "SHIP_TO",
    "street_1": "525 Royal Pkwy",
    "street_2": null,
    "city": "Nashville",
    "state": "TN",
    "postal_code": "37229",
    "country": "US"
  },
  {
    "type": "SHIP_TO",
    "street_1": "823 Congress Ave",
    "street_2": null,
    "city": "Austin",
    "state": "TX",
    "postal_code": "78701",
    "country": "US"
  },
  {
    "type": "SHIP_TO",
    "street_1": "230 W 200 S",
    "street_2": null,
    "city": "Salt Lake City",
    "state": "UT",
    "postal_code": "84101",
    "country": "US"
  },
  {
    "type": "SHIP_TO",
    "street_1": "1801 Brook Rd",
    "street_2": null,
    "city": "Richmond",
    "state": "VA",
    "postal_code": "23232",
    "country": "US"
  },
  {
    "type": "SHIP_TO",
    "street_1": "1 Main St",
    "street_2": null,
    "city": "Montpelier",
    "state": "VT",
    "postal_code": "05602",
    "country": "US"
  },
  {
    "type": "SHIP_TO",
    "street_1": "601 W Riverside Ave",
    "street_2": null,
    "city": "Spokane",
    "state": "WA",
    "postal_code": "99201",
    "country": "US"
  },
  {
    "type": "SHIP_TO",
    "street_1": "3902 Milwaukee St",
    "street_2": null,
    "city": "Madison",
    "state": "WI",
    "postal_code": "53714",
    "country": "US"
  },
  {
    "type": "SHIP_TO",
    "street_1": "1000 Virginia St E",
    "street_2": null,
    "city": "Charleston",
    "state": "WV",
    "postal_code": "25301",
    "country": "US"
  },
  {
    "type": "SHIP_TO",
    "street_1": "2120 Carey Ave",
    "street_2": null,
    "city": "Cheyenne",
    "state": "WY",
    "postal_code": "82001",
    "country": "US"
  }
]; 