import type { Lang } from './i18n';

export function copy(lang: Lang) {
  return (fr: string, en: string, ar: string) => lang === 'ar' ? ar : lang === 'en' ? en : fr;
}

export function labels(lang: Lang) {
  const l = copy(lang);
  return {
    owner:l('Propriétaire','Owner','المالك'),admin:l('Administration','Administration','الإدارة'),
    agent:l('Agent de terrain','Field agent','المعاين الميداني'),provider:l('Prestataire','Service provider','مقدم الخدمة'),
    dashboard:l('Vue d’ensemble','Overview','نظرة عامة'),properties:l('Biens','Properties','العقارات'),
    inspections:l('Visites','Inspections','المعاينات'),maintenance:l('Maintenance','Maintenance','الصيانة'),
    finances:l('Finances','Finances','المالية'),rentals:l('Locations','Rentals','الإيجارات'),
    documents:l('Documents','Documents','الوثائق'),notifications:l('Notifications','Notifications','الإشعارات'),
    settings:l('Mon profil','My profile','ملفي الشخصي'),support:l('Assistance','Support','الدعم'),
    customers:l('Comptes','Accounts','الحسابات'),providers:l('Prestataires','Providers','مقدمو الخدمات'),
    assignments:l('Missions','Assignments','المهام الميدانية'),tasks:l('Tâches','Tasks','المهام'),
    jobs:l('Interventions','Jobs','أعمال الصيانة'),quotations:l('Devis','Quotes','عروض الأسعار'),
    history:l('Historique','History','السجل'),city:l('Tanger','Tangier','طنجة'),
    signout:l('Se déconnecter','Sign out','تسجيل الخروج'), menu:l('Menu','Menu','القائمة'),
  };
}
