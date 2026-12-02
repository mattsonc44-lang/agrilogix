// Shared, render-time settings for AgriPlan helpers. AgriPlanModule refreshes these on
// every render (tenant's expense rates, crop list, APH data, …) so plain helper functions
// like getCropProfitability() can read them. One shared object, because ES module
// imports are read-only and these used to be separate module-level `let`s.
export const ps = {
  rotationConfig: null, // set below DEFAULT_ROTATION_CONFIG
  isAgriLogixTenant: false,
  flatAcreData: false, // true only for Flat Acre's own farms (see usesFlatAcreData)
  expRates: null,
  cropRates: null,
  tenantCrops: null,
  globallyIneligible: null,
  aphData: null,
  fieldHistory: null,
  cropPrices: null,
  tenantIdCache: null,
};
