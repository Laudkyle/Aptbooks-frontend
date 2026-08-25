import { ROUTES } from "../../constants/routes.js";
import { PERMISSIONS } from "../../constants/permissions.js";
import { Lazy, RequirePermission, AssetsWorkspaceLayout } from "../route-elements.jsx";
import { AssetsOverview, AssetAcquire, AssetCategories, AssetCategoryEdit, AssetCategoryNew, AssetDepreciation, AssetDetail, AssetDispose, AssetImpair, AssetRegister, AssetRegisterNew, AssetRevalue, AssetTransfer, DepreciationScheduleNew } from "../lazy-pages.jsx";
function guarded(element, any){return <RequirePermission any={any}><Lazy>{element}</Lazy></RequirePermission>}
export const assetsRoutes=[{
 path:ROUTES.assetsHome,
 element:<RequirePermission any={[PERMISSIONS.assetsFixedAssetsRead,PERMISSIONS.assetsFixedAssetsManage,PERMISSIONS.assetsCategoriesRead,PERMISSIONS.assetsCategoriesManage,PERMISSIONS.assetsDepreciationRun]}><AssetsWorkspaceLayout/></RequirePermission>,
 children:[
  {index:true,element:guarded(<AssetsOverview/>,[PERMISSIONS.assetsFixedAssetsRead,PERMISSIONS.assetsCategoriesRead])},
  {path:ROUTES.assetsCategories,element:guarded(<AssetCategories/>,[PERMISSIONS.assetsCategoriesRead,PERMISSIONS.assetsCategoriesManage])},
  {path:ROUTES.assetsCategoriesNew,element:guarded(<AssetCategoryNew/>,[PERMISSIONS.assetsCategoriesManage])},
  {path:ROUTES.assetsCategoryEdit(),element:guarded(<AssetCategoryEdit/>,[PERMISSIONS.assetsCategoriesManage])},
  {path:ROUTES.assetsRegister,element:guarded(<AssetRegister/>,[PERMISSIONS.assetsFixedAssetsRead,PERMISSIONS.assetsFixedAssetsManage])},
  {path:ROUTES.assetsRegisterNew,element:guarded(<AssetRegisterNew/>,[PERMISSIONS.assetsFixedAssetsManage])},
  {path:ROUTES.assetsAssetAcquire(),element:guarded(<AssetAcquire/>,[PERMISSIONS.assetsFixedAssetsManage])},
  {path:ROUTES.assetsAssetDispose(),element:guarded(<AssetDispose/>,[PERMISSIONS.assetsFixedAssetsManage])},
  {path:ROUTES.assetsAssetTransfer(),element:guarded(<AssetTransfer/>,[PERMISSIONS.assetsFixedAssetsManage])},
  {path:ROUTES.assetsAssetRevalue(),element:guarded(<AssetRevalue/>,[PERMISSIONS.assetsFixedAssetsManage])},
  {path:ROUTES.assetsAssetImpair(),element:guarded(<AssetImpair/>,[PERMISSIONS.assetsFixedAssetsManage])},
  {path:ROUTES.assetsAssetDeprScheduleNew(),element:guarded(<DepreciationScheduleNew/>,[PERMISSIONS.assetsFixedAssetsManage])},
  {path:ROUTES.assetsAssetDetail(":id"),element:guarded(<AssetDetail/>,[PERMISSIONS.assetsFixedAssetsRead,PERMISSIONS.assetsFixedAssetsManage])},
  {path:ROUTES.assetsDepreciation,element:guarded(<AssetDepreciation/>,[PERMISSIONS.assetsDepreciationRun,PERMISSIONS.assetsFixedAssetsRead])},
 ]
}];
