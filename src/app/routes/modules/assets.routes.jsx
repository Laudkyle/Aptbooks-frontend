import { ROUTES } from "../../constants/routes.js";
import { PERMISSIONS } from "../../constants/permissions.js";
import { Lazy, RequirePermission } from "../route-elements.jsx";
import {
  AssetAcquire,
  AssetCategories,
  AssetCategoryEdit,
  AssetCategoryNew,
  AssetDepreciation,
  AssetDetail,
  AssetDispose,
  AssetImpair,
  AssetRegister,
  AssetRegisterNew,
  AssetRevalue,
  AssetTransfer,
  DepreciationScheduleNew
} from "../lazy-pages.jsx";

// Phase 6 — Assets
export const assetsRoutes = [
  {
    path: ROUTES.assetsCategories,
    element: (
      <RequirePermission
        any={[
          PERMISSIONS.assetsCategoriesRead,
          PERMISSIONS.assetsCategoriesManage,
        ]}
      >
        <Lazy>
          <AssetCategories />
        </Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.assetsRegister,
    element: (
      <RequirePermission
        any={[
          PERMISSIONS.assetsFixedAssetsRead,
          PERMISSIONS.assetsFixedAssetsManage,
        ]}
      >
        <Lazy>
          <AssetRegister />
        </Lazy>
      </RequirePermission>
    ),
  },

  {
    path: ROUTES.assetsRegisterNew,
    element: (
      <RequirePermission any={[PERMISSIONS.assetsFixedAssetsManage]}>
        <Lazy>
          <AssetRegisterNew />
        </Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.assetsCategoriesNew,
    element: (
      <RequirePermission any={[PERMISSIONS.assetsCategoriesManage]}>
        <Lazy>
          <AssetCategoryNew />
        </Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.assetsCategoryEdit(),
    element: (
      <RequirePermission any={[PERMISSIONS.assetsCategoriesManage]}>
        <Lazy>
          <AssetCategoryEdit />
        </Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.assetsAssetAcquire(),
    element: (
      <RequirePermission any={[PERMISSIONS.assetsFixedAssetsManage]}>
        <Lazy>
          <AssetAcquire />
        </Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.assetsAssetDispose(),
    element: (
      <RequirePermission any={[PERMISSIONS.assetsFixedAssetsManage]}>
        <Lazy>
          <AssetDispose />
        </Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.assetsAssetTransfer(),
    element: (
      <RequirePermission any={[PERMISSIONS.assetsFixedAssetsManage]}>
        <Lazy>
          <AssetTransfer />
        </Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.assetsAssetRevalue(),
    element: (
      <RequirePermission any={[PERMISSIONS.assetsFixedAssetsManage]}>
        <Lazy>
          <AssetRevalue />
        </Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.assetsAssetImpair(),
    element: (
      <RequirePermission any={[PERMISSIONS.assetsFixedAssetsManage]}>
        <Lazy>
          <AssetImpair />
        </Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.assetsAssetDeprScheduleNew(),
    element: (
      <RequirePermission any={[PERMISSIONS.assetsFixedAssetsManage]}>
        <Lazy>
          <DepreciationScheduleNew />
        </Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.assetsAssetDetail(":id"),
    element: (
      <RequirePermission
        any={[
          PERMISSIONS.assetsFixedAssetsRead,
          PERMISSIONS.assetsFixedAssetsManage,
        ]}
      >
        <Lazy>
          <AssetDetail />
        </Lazy>
      </RequirePermission>
    ),
  },
  {
    path: ROUTES.assetsDepreciation,
    element: (
      <RequirePermission
        any={[
          PERMISSIONS.assetsDepreciationRun,
          PERMISSIONS.assetsFixedAssetsRead,
        ]}
      >
        <Lazy>
          <AssetDepreciation />
        </Lazy>
      </RequirePermission>
    ),
  },
];
