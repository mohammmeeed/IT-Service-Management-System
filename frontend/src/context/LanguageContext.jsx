// frontend/src/context/LanguageContext.jsx
import React, { createContext, useContext, useState, useEffect } from 'react';

const translations = {
  en: {
    // Brand & System
    brandTitle: 'Enterprise ITSM',
    systemSubtitle: 'v1.0 • Service Desk',
    systemName: 'IT Service Management System',
    
    // Navigation
    overview: 'Overview',
    serviceDesk: 'IT Service Desk',
    infrastructure: 'IT Infrastructure & ITAM',
    account: 'Account',
    dashboard: 'Dashboard',
    supportTickets: 'Support Tickets',
    knowledgeBase: 'Knowledge Base',
    itAssets: 'IT Assets (ITAM)',
    networkDevices: 'Network Devices',
    reportsAnalytics: 'Reports & Analytics',
    myProfile: 'My Profile',
    notifications: 'Notifications & Alerts',
    
    // Actions & Buttons
    newTicket: 'New Ticket',
    registerAsset: 'Register Asset',
    publishArticle: 'Publish Article',
    pingCheck: 'Ping Check',
    logout: 'Logout',
    edit: 'Edit',
    delete: 'Delete',
    cancel: 'Cancel',
    saveChanges: 'Save Changes',
    markRead: 'Mark Read',
    markAllRead: 'Mark all as read',
    viewAllNotifications: 'View all notifications',
    clearFilters: 'Clear Filters',
    applyFilter: 'Apply Filter',
    search: 'Search...',
    all: 'All',
    back: 'Back',
    saving: 'Saving...',
    loading: 'Loading...',
    refresh: 'Refresh',
    
    // Dashboard KPIs
    openTickets: 'Open Incidents',
    inProgress: 'In Progress',
    criticalIncidents: 'Critical Incidents',
    resolvedToday: 'Resolved Today',
    totalAssets: 'Total Hardware Assets',
    onlineDevices: 'Online Network Devices',
    activeTechnicians: 'Active Technicians',
    recentTickets: 'Recent Support Tickets',
    ticketsByStatus: 'Tickets by Status',
    ticketsByPriority: 'Tickets by Priority',
    ticketsOverTime: 'Incident Volume (Last 7 Days)',
    assetsByCategory: 'Assets by Category',
    
    // Reports
    executiveReports: 'Executive Reports & Service Desk Analytics',
    reportsSubtitle: 'SLA performance, technician workload, departmental ticket volumes, and asset distribution.',
    daily: 'Daily',
    weekly: 'Weekly',
    monthly: 'Monthly',
    customRange: 'Custom Range',
    startDate: 'Start Date',
    endDate: 'End Date',
    avgResolutionTime: 'Average Resolution Time',
    slaComplianceRate: 'SLA Compliance Rate',
    ticketsByTechnician: 'Tickets by Technician',
    ticketsByDepartment: 'Tickets by Department',
    networkDevicesByStatus: 'Network Devices Availability',
    
    // Knowledge Base
    kbTitle: 'IT Self-Service Knowledge Base',
    kbSubtitle: 'Troubleshooting guides, FAQs, network setups, and configuration manuals.',
    searchPlaceholder: 'Search solutions: VPN, Wi-Fi, Printer, Password Reset...',
    readGuide: 'Read Guide',
    categories: 'Categories',
    noArticlesFound: 'No articles found',
    
    // Common Table Headers
    ticketNumber: 'Ticket #',
    title: 'Title',
    category: 'Category',
    priority: 'Priority',
    status: 'Status',
    requester: 'Requester',
    assignee: 'Assignee',
    created: 'Created',
    actions: 'Actions',
    assetTag: 'Asset Tag',
    deviceName: 'Device Name',
    type: 'Type',
    ipAddress: 'IP Address',
    macAddress: 'MAC Address',
    location: 'Location',
    manufacturer: 'Manufacturer',
    model: 'Model',
    warranty: 'Warranty'
  },
  
  fr: {
    // Brand & System
    brandTitle: 'ITSM Entreprise',
    systemSubtitle: 'v1.0 • Centre de Services',
    systemName: 'Système de Gestion des Services Informatiques',
    
    // Navigation
    overview: 'Vue d\'ensemble',
    serviceDesk: 'Support Informatique',
    infrastructure: 'Infrastructure & ITAM',
    account: 'Compte',
    dashboard: 'Tableau de Bord',
    supportTickets: 'Tickets d\'Incidents',
    knowledgeBase: 'Base de Connaissances',
    itAssets: 'Actifs IT (ITAM)',
    networkDevices: 'Équipements Réseau',
    reportsAnalytics: 'Rapports & Statistiques',
    myProfile: 'Mon Profil',
    notifications: 'Notifications & Alertes',
    
    // Actions & Buttons
    newTicket: '+ Nouveau Ticket',
    registerAsset: '+ Enregistrer un Actif',
    publishArticle: '+ Publier un Article',
    pingCheck: 'Test Ping',
    logout: 'Déconnexion',
    edit: 'Modifier',
    delete: 'Supprimer',
    cancel: 'Annuler',
    saveChanges: 'Enregistrer les modifications',
    markRead: 'Marquer comme lu',
    markAllRead: 'Tout marquer comme lu',
    viewAllNotifications: 'Voir toutes les notifications',
    clearFilters: 'Effacer les filtres',
    applyFilter: 'Appliquer',
    search: 'Rechercher...',
    all: 'Tous',
    back: 'Retour',
    saving: 'Enregistrement...',
    loading: 'Chargement...',
    refresh: 'Actualiser',
    
    // Dashboard KPIs
    openTickets: 'Incidents Ouverts',
    inProgress: 'En Cours de Traitement',
    criticalIncidents: 'Incidents Critiques',
    resolvedToday: 'Résolus Aujourd\'hui',
    totalAssets: 'Total des Actifs Matériels',
    onlineDevices: 'Équipements Réseau en Ligne',
    activeTechnicians: 'Techniciens Actifs',
    recentTickets: 'Derniers Tickets de Support',
    ticketsByStatus: 'Tickets par Statut',
    ticketsByPriority: 'Tickets par Priorité',
    ticketsOverTime: 'Volume d\'Incidents (7 derniers jours)',
    assetsByCategory: 'Actifs par Catégorie',
    
    // Reports
    executiveReports: 'Rapports Décisionnels & Analyses Service Desk',
    reportsSubtitle: 'Performance SLA, charge de travail des techniciens, volume par département et répartition du matériel.',
    daily: 'Quotidien',
    weekly: 'Hebdomadaire',
    monthly: 'Mensuel',
    customRange: 'Période Personnalisée',
    startDate: 'Date Début',
    endDate: 'Date Fin',
    avgResolutionTime: 'Temps Moyen de Résolution',
    slaComplianceRate: 'Taux de Respect des SLA',
    ticketsByTechnician: 'Tickets par Technicien',
    ticketsByDepartment: 'Tickets par Département',
    networkDevicesByStatus: 'Disponibilité du Réseau',
    
    // Knowledge Base
    kbTitle: 'Base de Connaissances & Auto-Dépannage',
    kbSubtitle: 'Guides pas-à-pas, FAQ, configurations réseau et manuels de support.',
    searchPlaceholder: 'Rechercher une solution : VPN, Wi-Fi, Imprimante, Mot de passe...',
    readGuide: 'Lire le Guide',
    categories: 'Catégories',
    noArticlesFound: 'Aucun article trouvé',
    
    // Common Table Headers
    ticketNumber: 'N° Ticket',
    title: 'Titre',
    category: 'Catégorie',
    priority: 'Priorité',
    status: 'Statut',
    requester: 'Demandeur',
    assignee: 'Assigné à',
    created: 'Créé le',
    actions: 'Actions',
    assetTag: 'Tag d\'Actif',
    deviceName: 'Nom de l\'Équipement',
    type: 'Type',
    ipAddress: 'Adresse IP',
    macAddress: 'Adresse MAC',
    location: 'Emplacement',
    manufacturer: 'Fabricant',
    model: 'Modèle',
    warranty: 'Garantie'
  },
  
  ar: {
    // Brand & System
    brandTitle: 'منظومة ITSM للمؤسسات',
    systemSubtitle: 'الإصدار 1.0 • مكتب الدعم الفني',
    systemName: 'نظام إدارة خدمات تكنولوجيا المعلومات',
    
    // Navigation
    overview: 'نظرة عامة',
    serviceDesk: 'مكتب الدعم الفني',
    infrastructure: 'البنية التحتية والأصول',
    account: 'الحساب',
    dashboard: 'لوحة التحكم',
    supportTickets: 'تذاكر الدعم الفني',
    knowledgeBase: 'قاعدة المعرفة',
    itAssets: 'إدارة الأصول (ITAM)',
    networkDevices: 'أجهزة الشبكة',
    reportsAnalytics: 'التقارير والإحصائيات',
    myProfile: 'ملفي الشخصي',
    notifications: 'الإشعارات والتنبيهات',
    
    // Actions & Buttons
    newTicket: '+ تذكرة جديدة',
    registerAsset: '+ تسجيل أصل جديد',
    publishArticle: '+ نشر مقال جديد',
    pingCheck: 'فحص الاتصال Ping',
    logout: 'تسجيل الخروج',
    edit: 'تعديل',
    delete: 'حذف',
    cancel: 'إلغاء',
    saveChanges: 'حفظ التغييرات',
    markRead: 'تحديد كمقروء',
    markAllRead: 'تحديد الكل كمقروء',
    viewAllNotifications: 'عرض كافة الإشعارات',
    clearFilters: 'إلغاء التصفية',
    applyFilter: 'تطبيق التصفية',
    search: 'بحث...',
    all: 'الكل',
    back: 'رجوع',
    saving: 'جارٍ الحفظ...',
    loading: 'جارٍ التحميل...',
    refresh: 'تحديث',
    
    // Dashboard KPIs
    openTickets: 'التذاكر المفتوحة',
    inProgress: 'قيد المعالجة',
    criticalIncidents: 'الأعطال الحرجة',
    resolvedToday: 'تم حلها اليوم',
    totalAssets: 'إجمالي الأصول والأجهزة',
    onlineDevices: 'أجهزة الشبكة المتصلة',
    activeTechnicians: 'الفنيون النشطون',
    recentTickets: 'أحدث تذاكر الدعم',
    ticketsByStatus: 'التذاكر حسب الحالة',
    ticketsByPriority: 'التذاكر حسب درجة الأهمية',
    ticketsOverTime: 'معدل التذاكر (آخر 7 أيام)',
    assetsByCategory: 'الأصول حسب الصنف',
    
    // Reports
    executiveReports: 'التقارير الإدارية وتحليلات الدعم الفني',
    reportsSubtitle: 'مؤشرات أداء اتفاقية مستوى الخدمة SLA، إنتاجية الفنيين، وتوزيع الأجهزة والأقسام.',
    daily: 'يومي',
    weekly: 'أسبوعي',
    monthly: 'شهري',
    customRange: 'فترة مخصصة',
    startDate: 'تاريخ البداية',
    endDate: 'تاريخ النهاية',
    avgResolutionTime: 'متوسط وقت الحل',
    slaComplianceRate: 'نسبة الالتزام بالـ SLA',
    ticketsByTechnician: 'التذاكر حسب الفني',
    ticketsByDepartment: 'التذاكر حسب القسم',
    networkDevicesByStatus: 'استقرار وجاهزية الشبكة',
    
    // Knowledge Base
    kbTitle: 'قاعدة المعرفة للدعم الذاتي',
    kbSubtitle: 'أدلة استكشاف الأخطاء وإصلاحها، إعدادات الشبكة، والأسئلة الشائعة.',
    searchPlaceholder: 'ابحث عن حل: VPN، طابعة، واي فاي، كلمة المرور...',
    readGuide: 'قراءة الدليل',
    categories: 'الأقسام',
    noArticlesFound: 'لا توجد مقالات متطابقة',
    
    // Common Table Headers
    ticketNumber: 'رقم التذكرة',
    title: 'العنوان',
    category: 'القسم',
    priority: 'الأولوية',
    status: 'الحالة',
    requester: 'مقدم الطلب',
    assignee: 'المُكلف بالحل',
    created: 'تاريخ الإنشاء',
    actions: 'الإجراءات',
    assetTag: 'كود الأصل',
    deviceName: 'اسم الجهاز',
    type: 'النوع',
    ipAddress: 'عنوان IP',
    macAddress: 'عنوان MAC',
    location: 'الموقع',
    manufacturer: 'الشركة المصنعة',
    model: 'الموديل',
    warranty: 'الضمان'
  }
};

const LanguageContext = createContext();

export const LanguageProvider = ({ children }) => {
  const [lang, setLang] = useState(() => localStorage.getItem('itsm_lang') || 'fr');

  useEffect(() => {
    localStorage.setItem('itsm_lang', lang);
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.body.classList.toggle('rtl-mode', lang === 'ar');
  }, [lang]);

  const t = (key) => {
    return translations[lang]?.[key] || translations['en']?.[key] || key;
  };

  const changeLanguage = (newLang) => {
    if (translations[newLang]) {
      setLang(newLang);
    }
  };

  return (
    <LanguageContext.Provider value={{ lang, changeLanguage, t, isRTL: lang === 'ar' }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useTranslation = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useTranslation must be used within a LanguageProvider');
  }
  return context;
};
