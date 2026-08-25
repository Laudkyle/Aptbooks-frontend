import { BarChart3, Building2, FolderTree, LayoutDashboard, TrendingDown } from 'lucide-react';
import { ROUTES } from '../../app/constants/routes.js';
import { PERMISSIONS } from '../../app/constants/permissions.js';

export const ASSETS_PRIMARY_NAV = [
  { key:'overview', label:'Overview', description:'Portfolio health and accounting readiness', to:ROUTES.assetsHome, icon:LayoutDashboard, end:true, any:[PERMISSIONS.assetsFixedAssetsRead,PERMISSIONS.assetsCategoriesRead] },
  { key:'register', label:'Asset register', description:'Acquisition, custody and lifecycle', to:ROUTES.assetsRegister, icon:Building2, any:[PERMISSIONS.assetsFixedAssetsRead,PERMISSIONS.assetsFixedAssetsManage] },
  { key:'depreciation', label:'Depreciation', description:'Schedules, preview, posting and reversals', to:ROUTES.assetsDepreciation, icon:TrendingDown, any:[PERMISSIONS.assetsDepreciationRun,PERMISSIONS.assetsFixedAssetsRead] },
  { key:'categories', label:'Categories', description:'Accounting policy and posting defaults', to:ROUTES.assetsCategories, icon:FolderTree, any:[PERMISSIONS.assetsCategoriesRead,PERMISSIONS.assetsCategoriesManage] },
];

export const ASSETS_SECTION_META = {
  overview:{label:'Portfolio overview',icon:LayoutDashboard}, register:{label:'Asset register',icon:Building2},
  depreciation:{label:'Depreciation',icon:TrendingDown}, categories:{label:'Asset categories',icon:FolderTree}, reports:{label:'Asset reporting',icon:BarChart3}
};
export function assetSectionForPath(path=''){
  if(path.startsWith('/assets/depreciation')) return 'depreciation';
  if(path.startsWith('/assets/categories')) return 'categories';
  if(path.startsWith('/assets/register')) return 'register';
  return 'overview';
}
