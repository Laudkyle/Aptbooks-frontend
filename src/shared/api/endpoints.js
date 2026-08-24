import { authEndpoints } from "./endpoints/auth.endpoints.js";
import { coreEndpoints } from "./endpoints/core.endpoints.js";
import { accountingEndpoints } from "./endpoints/accounting.endpoints.js";
import { workflowEndpoints } from "./endpoints/workflow.endpoints.js";
import { healthEndpoints } from "./endpoints/health.endpoints.js";
import { modulesEndpoints } from "./endpoints/modules.endpoints.js";
import { complianceEndpoints } from "./endpoints/compliance.endpoints.js";
import { reportingEndpoints } from "./endpoints/reporting.endpoints.js";
import { utilitiesEndpoints } from "./endpoints/utilities.endpoints.js";
import { documentTypesEndpoints } from "./endpoints/documentTypes.endpoints.js";
import { approvalLevelsEndpoints } from "./endpoints/approvalLevels.endpoints.js";
import { approvalMappingsEndpoints } from "./endpoints/approvalMappings.endpoints.js";
import { documentsEndpoints } from "./endpoints/documents.endpoints.js";
import { searchEndpoint } from "./endpoints/search.endpoints.js";

export const endpoints = {
  auth: authEndpoints,
  core: coreEndpoints,
  accounting: accountingEndpoints,
  search: searchEndpoint,
  workflow: workflowEndpoints,
  health: healthEndpoints,
  modules: modulesEndpoints,
  compliance: complianceEndpoints,
  reporting: reportingEndpoints,
  utilities: utilitiesEndpoints,
  documentTypes: documentTypesEndpoints,
  approvalLevels: approvalLevelsEndpoints,
  approvalMappings: approvalMappingsEndpoints,
  documents: documentsEndpoints,
};
