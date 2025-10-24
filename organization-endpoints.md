## 1. Create Organization

**POST** `/v1/organizations`

```bash
curl -X POST https://api.trykintsugi.com/v1/organizations \
  -H "Authorization: Bearer YOUR_AUTH_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Acme Corporation",
    "is_test": false
  }'
```

**Required Headers:**
- `Authorization: Bearer YOUR_AUTH_TOKEN`
- `Content-Type: application/json`

**Required Fields:**
- `name` (string) - Organization name
- `is_test` (boolean) - Whether this is a test organization

## 2. Business Details

**PUT** `/v1/organization_details/business_details/`

```bash
curl -X PUT https://api.trykintsugi.com/v1/organization_details/business_details/ \
  -H "Authorization: Bearer YOUR_AUTH_TOKEN" \
  -H "x-organization-id: org_12345" \
  -H "Content-Type: application/json" \
  -d '{
    "business_name": "Acme Corporation LLC",
    "entity_type": "LLC",
    "dba": "Acme Corp",
    "incorporation_state": "Delaware",
    "incorporation_country": "US",
    "ein": "12-3456789",
    "company_address_1": "123 Business St",
    "company_address_2": "Suite 100",
    "company_city": "San Francisco",
    "company_state": "California",
    "company_postal_code": "94105",
    "company_country_code": "US",
    "business_description": "Software development and consulting services",
    "tax_id": "123456789",
    "home_state_registration": "12345678",
    "first_operations_date": "2023-01-15",
    "auto_register": true,
    "auto_file": true
  }'
```

**Required Headers:**
- `Authorization: Bearer YOUR_AUTH_TOKEN`
- `x-organization-id: YOUR_ORG_ID`
- `Content-Type: application/json`

**Required Fields:**
- `business_name` (string) - Legal business name
- `entity_type` (EntityTypeEnum) - Entity type
- `incorporation_state` (string) - State of incorporation
- `incorporation_country` (CountryCodeEnum) - Country of incorporation
- `ein` (string) - Country Business ID
- `company_address_1` (string) - Primary address
- `company_city` (string) - City
- `company_state` (string) - State/Province
- `company_postal_code` (string) - Postal code
- `company_country_code` (CountryCodeEnum) - Country code
- `business_description` (string) - Business description
- `home_state_registration` (string) - Home state registration number
- `first_operations_date` (date) - First operations date

## 3. Business Address

**PUT** `/v1/organization_details/business_address/`

```bash
curl -X PUT https://api.trykintsugi.com/v1/organization_details/business_address/ \
  -H "Authorization: Bearer YOUR_AUTH_TOKEN" \
  -H "x-organization-id: org_12345" \
  -H "Content-Type: application/json" \
  -d '{
    "business_name": "Acme Corporation LLC",
    "company_address_1": "456 Main Street",
    "company_address_2": "Floor 2",
    "company_city": "New York",
    "company_state": "New York",
    "company_postal_code": "10001",
    "company_country_code": "US"
  }'
```

**Required Headers:**
- `Authorization: Bearer YOUR_AUTH_TOKEN`
- `x-organization-id: YOUR_ORG_ID`
- `Content-Type: application/json`

**Required Fields:**
- `business_name` (string) - Business name
- `company_city` (string) - City
- `company_state` (string) - State
- `company_postal_code` (string) - Postal code

## 4. Business Information

**PUT** `/v1/organization_details/business_information/`

```bash
curl -X PUT https://api.trykintsugi.com/v1/organization_details/business_information/ \
  -H "Authorization: Bearer YOUR_AUTH_TOKEN" \
  -H "x-organization-id: org_12345" \
  -H "Content-Type: application/json" \
  -d '{
    "business_phone": "+1-555-123-4567",
    "business_email": "contact@acmecorp.com",
    "business_address_1": "789 Business Ave",
    "business_address_2": null,
    "business_city": "Los Angeles",
    "business_state": "California",
    "business_postal_code": "90210",
    "business_country_code": "US",
    "business_mailing_address_1": "PO Box 12345",
    "business_mailing_address_2": null,
    "business_mailing_city": "Los Angeles",
    "business_mailing_state": "California",
    "business_mailing_postal_code": "90211",
    "business_mailing_country_code": "US",
    "business_fiscal_year_end": "2023-12-31",
    "accounting_model": "ACCRUAL"
  }'
```

**Required Headers:**
- `Authorization: Bearer YOUR_AUTH_TOKEN`
- `x-organization-id: YOUR_ORG_ID`
- `Content-Type: application/json`

**Required Fields:**
- `business_phone` (string) - Business phone
- `business_email` (string) - Business email
- `business_address_1` (string) - Business address
- `business_city` (string) - Business city
- `business_state` (string) - Business state
- `business_postal_code` (string) - Business postal code
- `business_country_code` (CountryCodeEnum) - Business country
- `business_mailing_address_1` (string) - Mailing address
- `business_mailing_city` (string) - Mailing city
- `business_mailing_state` (string) - Mailing state
- `business_mailing_postal_code` (string) - Mailing postal code
- `business_mailing_country_code` (CountryCodeEnum) - Mailing country
- `business_fiscal_year_end` (date) - Fiscal year end

## 5. Business Contact Person

**PUT** `/v1/organization_details/business_contact/`

```bash
curl -X PUT https://api.trykintsugi.com/v1/organization_details/business_contact/ \
  -H "Authorization: Bearer YOUR_AUTH_TOKEN" \
  -H "x-organization-id: org_12345" \
  -H "Content-Type: application/json" \
  -d '{
    "business_contact_name": "John Smith",
    "business_contact_phone": "+1-555-987-6543",
    "business_contact_email": "john.smith@acmecorp.com",
    "business_contact_dob": "1980-05-15",
    "business_contact_title": "CEO",
    "business_contact_address_1": "123 Executive Blvd",
    "business_contact_address_2": "Apt 5A",
    "business_contact_city": "Miami",
    "business_contact_state": "Florida",
    "business_contact_postal_code": "33101",
    "business_contact_country_code": "US",
    "business_contact_ssn": "123-45-6789",
    "business_contact_dl": "D123456789"
  }'
```

**Required Headers:**
- `Authorization: Bearer YOUR_AUTH_TOKEN`
- `x-organization-id: YOUR_ORG_ID`
- `Content-Type: application/json`

**Required Fields:**
- `business_contact_name` (string) - Contact name
- `business_contact_phone` (string) - Contact phone
- `business_contact_email` (string) - Contact email
- `business_contact_dob` (date) - Date of birth
- `business_contact_title` (string) - Job title
- `business_contact_address_1` (string) - Contact address
- `business_contact_city` (string) - Contact city
- `business_contact_state` (string) - Contact state
- `business_contact_postal_code` (string) - Contact postal code
- `business_contact_country_code` (CountryCodeEnum) - Contact country
- `business_contact_ssn` (string) - Social Security Number
- `business_contact_dl` (string) - Driver's License Number

## 6. Business Owners

**PUT** `/v1/organization_details/business_owners/`

```bash
curl -X PUT https://api.trykintsugi.com/v1/organization_details/business_owners/ \
  -H "Authorization: Bearer YOUR_AUTH_TOKEN" \
  -H "x-organization-id: org_12345" \
  -H "Content-Type: application/json" \
  -d '{
    "business_owner1_name": "Jane Doe",
    "business_owner1_phone": "+1-555-111-2222",
    "business_owner1_email": "jane.doe@acmecorp.com",
    "business_owner1_dob": "1975-08-20",
    "business_owner1_title": "Founder",
    "business_owner1_address_1": "456 Owner Lane",
    "business_owner1_address_2": null,
    "business_owner1_city": "Austin",
    "business_owner1_state": "Texas",
    "business_owner1_postal_code": "73301",
    "business_owner1_country_code": "US",
    "business_owner1_ssn": "987-65-4321",
    "business_owner1_dl": "TX987654321",
    "business_owner1_percent_ownership": "60",
    "business_owner2_name": "Bob Johnson",
    "business_owner2_phone": "+1-555-333-4444",
    "business_owner2_email": "bob.johnson@acmecorp.com",
    "business_owner2_dob": "1978-12-10",
    "business_owner2_title": "Co-Founder",
    "business_owner2_address_1": "789 Partner St",
    "business_owner2_address_2": null,
    "business_owner2_city": "Austin",
    "business_owner2_state": "Texas",
    "business_owner2_postal_code": "73302",
    "business_owner2_country_code": "US",
    "business_owner2_ssn": "456-78-9123",
    "business_owner2_dl": "TX456789123",
    "business_owner2_percent_ownership": "40",
    "business_owner3_name": null,
    "business_owner3_phone": null,
    "business_owner3_email": null,
    "business_owner3_dob": null,
    "business_owner3_title": null,
    "business_owner3_address_1": null,
    "business_owner3_address_2": null,
    "business_owner3_city": null,
    "business_owner3_state": null,
    "business_owner3_postal_code": null,
    "business_owner3_country_code": null,
    "business_owner3_ssn": null,
    "business_owner3_dl": null,
    "business_owner3_percent_ownership": null
  }'
```

**Required Headers:**
- `Authorization: Bearer YOUR_AUTH_TOKEN`
- `x-organization-id: YOUR_ORG_ID`
- `Content-Type: application/json`

**Required Fields (for Owner 1):**
- `business_owner1_name` (string) - Owner name
- `business_owner1_phone` (string) - Owner phone
- `business_owner1_email` (string) - Owner email
- `business_owner1_dob` (date) - Owner date of birth
- `business_owner1_title` (string) - Owner title
- `business_owner1_address_1` (string) - Owner address
- `business_owner1_city` (string) - Owner city
- `business_owner1_state` (string) - Owner state
- `business_owner1_postal_code` (string) - Owner postal code
- `business_owner1_country_code` (CountryCodeEnum) - Owner country
- `business_owner1_ssn` (string) - Owner SSN
- `business_owner1_dl` (string) - Owner driver's license
- `business_owner1_percent_ownership` (string) - Ownership percentage

## 7. Get Organization Details

**GET** `/v1/organization_details`

```bash
curl -X GET https://api.trykintsugi.com/v1/organization_details \
  -H "Authorization: Bearer YOUR_AUTH_TOKEN" \
  -H "x-organization-id: org_12345"
```

**Required Headers:**
- `Authorization: Bearer YOUR_AUTH_TOKEN`
- `x-organization-id: YOUR_ORG_ID`

## 8. Create API Key

**POST** `/v1/organizations/api_keys`

```bash
curl -X POST https://api.trykintsugi.com/v1/organizations/api_keys \
  -H "Authorization: Bearer YOUR_AUTH_TOKEN" \
  -H "x-organization-id: org_12345" \
  -H "Content-Type: application/json" \
  -d '{
    "expires_at_seconds": 1735689600,
    "metadata": {
      "purpose": "production_api",
      "created_by": "john.smith@acmecorp.com"
    }
  }'
```

**Required Headers:**
- `Authorization: Bearer YOUR_AUTH_TOKEN`
- `x-organization-id: YOUR_ORG_ID`
- `Content-Type: application/json`

**Optional Fields:**
- `expires_at_seconds` (integer) - Unix timestamp for expiration
- `metadata` (object) - Key-value pairs for additional information

## Authentication Notes

1. **PropelAuth Token**: All endpoints require a valid PropelAuth Bearer token
2. **Organization ID**: Most endpoints require the `x-organization-id` header with your organization ID
3. **User Permissions**: Some endpoints require Admin or Owner role within the organization
4. **Country Codes**: Use ISO 3166-1 alpha-2 format (e.g., "US", "CA", "GB")
5. **Entity Types**: Valid values include "LLC", "CORPORATION", "S_CORPORATION", etc.
6. **Dates**: Use ISO 8601 format (YYYY-MM-DD)

The typical onboarding flow would be:
1. Create organization → Get organization ID
2. Set business details → Core company information
3. Set business information → Operational details
4. Set business contact → Key contact person
5. Set business owners → Ownership structure
6. Generate API keys → For programmatic access

Here's the complete documentation with all required enums and strict parameter values for the organization onboarding endpoints:

## Enum Values and Required Parameters

### Entity Types (`entity_type`)
Valid values from `EntityTypeEnum`:
```
"C_CORPORATION"
"COOPERATIVE_CO_OP" 
"CORPORATION"
"GENERAL_PARTNERSHIP"
"HYBRID_LLC"
"JOINT_VENTURE"
"LLC"
"LLC_TAXED_AS_C_CORPORATION"
"LLC_TAXED_AS_S_CORPORATION"
"LIMITED_LIABILITY_LIMITED_PARTNERSHIP"
"LIMITED_LIABILITY_PARTNERSHIP"
"LIMITED_PARTNERSHIP"
"MULTI_MEMBER_LLC"
"NONPROFIT"
"PROFESSIONAL_LLC"
"SINGLE_MEMBER_LLC"
"S_CORPORATION"
"SOLE_PROPRIETORSHIP"
```

### Country Codes (`*_country_code`)
Valid values from `CountryCodeEnum` (ISO 3166-1 alpha-2):
```
"US" - United States
"CA" - Canada
"GB" - United Kingdom
"AU" - Australia
"DE" - Germany
"FR" - France
"IT" - Italy
"ES" - Spain
"NL" - Netherlands
"BE" - Belgium
"AT" - Austria
"CH" - Switzerland
"SE" - Sweden
"NO" - Norway
"DK" - Denmark
"FI" - Finland
"IE" - Ireland
"PT" - Portugal
"LU" - Luxembourg
"PL" - Poland
"CZ" - Czech Republic
"HU" - Hungary
"SK" - Slovakia
"SI" - Slovenia
"EE" - Estonia
"LV" - Latvia
"LT" - Lithuania
"MT" - Malta
"CY" - Cyprus
"BG" - Bulgaria
"RO" - Romania
"HR" - Croatia
"GR" - Greece
"ZZ_EU" - European Union (special case)
```

### Accounting Methods (`accounting_model`)
Valid values from `AccountingModelEnum`:
```
"ACCRUAL" - Accrual accounting
"CASH" - Cash accounting
```

### Bank Account Types (`account_type`)
Valid values from `BankAccountTypeEnum`:
```
"CHECKING" - Checking account
"SAVINGS" - Savings account
```

## Updated Endpoint Examples with Enum Documentation

### 1. Business Details Endpoint

**PUT** `/v1/organization_details/business_details/`

```bash
curl -X PUT https://api.trykintsugi.com/v1/organization_details/business_details/ \
  -H "Authorization: Bearer YOUR_AUTH_TOKEN" \
  -H "x-organization-id: org_12345" \
  -H "Content-Type: application/json" \
  -d '{
    "business_name": "Acme Corporation LLC",
    "entity_type": "LLC",
    "dba": "Acme Corp",
    "incorporation_state": "Delaware",
    "incorporation_country": "US",
    "ein": "12-3456789",
    "company_address_1": "123 Business St",
    "company_address_2": "Suite 100",
    "company_city": "San Francisco",
    "company_state": "California",
    "company_postal_code": "94105",
    "company_country_code": "US",
    "business_description": "Software development and consulting services",
    "tax_id": "123456789",
    "home_state_registration": "12345678",
    "first_operations_date": "2023-01-15",
    "auto_register": true,
    "auto_file": true
  }'
```

**Enum Parameters:**
- `entity_type`: Must be one of the EntityTypeEnum values (e.g., "LLC", "CORPORATION", "S_CORPORATION")
- `incorporation_country`: Must be a valid CountryCodeEnum (e.g., "US", "CA", "GB")
- `company_country_code`: Must be a valid CountryCodeEnum

### 2. Business Information Endpoint

**PUT** `/v1/organization_details/business_information/`

```bash
curl -X PUT https://api.trykintsugi.com/v1/organization_details/business_information/ \
  -H "Authorization: Bearer YOUR_AUTH_TOKEN" \
  -H "x-organization-id: org_12345" \
  -H "Content-Type: application/json" \
  -d '{
    "business_phone": "+1-555-123-4567",
    "business_email": "contact@acmecorp.com",
    "business_address_1": "789 Business Ave",
    "business_address_2": null,
    "business_city": "Los Angeles",
    "business_state": "California",
    "business_postal_code": "90210",
    "business_country_code": "US",
    "business_mailing_address_1": "PO Box 12345",
    "business_mailing_address_2": null,
    "business_mailing_city": "Los Angeles",
    "business_mailing_state": "California",
    "business_mailing_postal_code": "90211",
    "business_mailing_country_code": "US",
    "business_fiscal_year_end": "2023-12-31",
    "accounting_model": "ACCRUAL"
  }'
```

**Enum Parameters:**
- `business_country_code`: Must be a valid CountryCodeEnum
- `business_mailing_country_code`: Must be a valid CountryCodeEnum  
- `accounting_model`: Must be either "ACCRUAL" or "CASH"

### 3. Business Contact Person Endpoint

**PUT** `/v1/organization_details/business_contact/`

**Enum Parameters:**
- `business_contact_country_code`: Must be a valid CountryCodeEnum

### 4. Business Owners Endpoint

**PUT** `/v1/organization_details/business_owners/`

**Enum Parameters:**
- `business_owner1_country_code`: Must be a valid CountryCodeEnum
- `business_owner2_country_code`: Must be a valid CountryCodeEnum (if provided)
- `business_owner3_country_code`: Must be a valid CountryCodeEnum (if provided)

### 5. Business Address Endpoint

**PUT** `/v1/organization_details/business_address/`

**Enum Parameters:**
- `company_country_code`: Must be a valid CountryCodeEnum

## Bank Details Endpoint (Additional)

**PUT** `/v1/bank_details/`

```bash
curl -X PUT https://api.trykintsugi.com/v1/bank_details/ \
  -H "Authorization: Bearer YOUR_AUTH_TOKEN" \
  -H "x-organization-id: org_12345" \
  -H "Content-Type: application/json" \
  -d '{
    "bank_name": "Chase Bank",
    "account_number": "1234567890",
    "account_type": "CHECKING",
    "account_holder_name": "Acme Corporation LLC",
    "routing_number": "021000021"
  }'
```

**Enum Parameters:**
- `account_type`: Must be either "CHECKING" or "SAVINGS"

## Date Format Requirements

All date fields must use ISO 8601 format (YYYY-MM-DD):
- `first_operations_date`: "2023-01-15"
- `business_fiscal_year_end`: "2023-12-31"
- `business_contact_dob`: "1980-05-15"
- `business_owner1_dob`: "1975-08-20"

## Email Format Requirements

All email fields must be valid email addresses:
- `business_email`: Must match email regex pattern
- `business_contact_email`: Must match email regex pattern
- `business_owner1_email`: Must match email regex pattern

## Phone Format Requirements

Phone numbers should include country code:
- `business_phone`: "+1-555-123-4567"
- `business_contact_phone`: "+1-555-987-6543"

## String Length Limits

Based on the model definitions:
- `business_name`: Max 200 characters
- `dba`: Max 200 characters
- `ein`: Max 200 characters
- `business_description`: Max 2000 characters
- `business_phone`: Max 100 characters
- `business_email`: Max 100 characters
- Address fields: Max 200 characters
- Postal codes: Max 100 characters
- SSN/DL fields: Max 100-200 characters

## Validation Notes

1. **Required vs Optional**: Fields marked as required in the validation schemas must be provided
2. **Email Validation**: Email fields are validated against regex pattern
3. **Country/State Consistency**: State codes should be valid for the selected country
4. **Ownership Percentages**: Should be numeric strings representing percentages
5. **SSN/DL Fields**: Can accept "NA" if not available
6. **Auto Flags**: `auto_register` and `auto_file` are boolean values

