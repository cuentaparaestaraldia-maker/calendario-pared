/**
 * workspaceManager.js
 * Gestor de projectes de nivell superior (Multi-Calendari).
 * Permet crear, seleccionar, reanomenar, duplicar i eliminar múltiples calendaris
 * guardats de forma independent a LocalStorage.
 */

const WorkspaceManager = {
  STORAGE_KEY: 'wallplan_workspace_v1',
  LEGACY_DATA_KEY: 'wallplan_calendar_data_v1',
  LEGACY_CONFIG_KEY: 'wallplan_config_v1',
  LEGACY_LOGO_KEY: 'wallplan_custom_logo',

  workspace: {
    activeId: 'cal_default',
    calendars: {}
  },

  /**
   * Inicialitza el WorkspaceManager i carrega/migra les dades existents
   */
  init() {
    const raw = localStorage.getItem(this.STORAGE_KEY);
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object' && parsed.calendars && typeof parsed.calendars === 'object') {
          this.workspace = parsed;
        } else {
          this.createDefaultWorkspace();
        }
      } catch (e) {
        console.error('Error al llegir el workspace de calendaris:', e);
        this.createDefaultWorkspace();
      }
    } else {
      // Migrar dades existents si n'hi ha, o crear el primer projecte per defecte
      this.migrateOrInit();
    }

    // Sanititzar tots els calendaris existents per garantir que cap propietat sigui undefined
    const sanitized = {};
    if (this.workspace.calendars && typeof this.workspace.calendars === 'object') {
      for (const [id, cal] of Object.entries(this.workspace.calendars)) {
        if (cal) {
          sanitized[id] = this.sanitizeCalendar(cal, id, (cal && cal.name) ? cal.name : 'Calendari');
        }
      }
    }
    this.workspace.calendars = sanitized;

    // Assegurar que com a mínim hi ha 1 calendari
    if (Object.keys(this.workspace.calendars).length === 0) {
      this.createDefaultWorkspace();
    }

    if (!this.workspace.activeId || !this.workspace.calendars[this.workspace.activeId]) {
      this.workspace.activeId = Object.keys(this.workspace.calendars)[0];
    }

    this.save();
    return this.getActiveCalendar();
  },

  /**
   * Sanititza un objecte de calendari per blindar l'aplicació contra estructures antigues o corruptes
   */
  sanitizeCalendar(cal, defaultId, defaultName) {
    const template = this.generateNewCalendarObject(defaultId, defaultName);
    if (!cal || typeof cal !== 'object') {
      return template;
    }
    const id = cal.id || defaultId;
    const name = cal.name || defaultName;
    const rawConfig = (cal.config && typeof cal.config === 'object') ? cal.config : {};
    const config = {
      ...template.config,
      ...rawConfig,
      customDayTypes: {
        custom1: {
          ...template.config.customDayTypes.custom1,
          ...(rawConfig.customDayTypes && rawConfig.customDayTypes.custom1 ? rawConfig.customDayTypes.custom1 : {})
        },
        custom2: {
          ...template.config.customDayTypes.custom2,
          ...(rawConfig.customDayTypes && rawConfig.customDayTypes.custom2 ? rawConfig.customDayTypes.custom2 : {})
        }
      }
    };
    const data = (cal.data && typeof cal.data === 'object') 
      ? {
        members: Array.isArray(cal.data.members) ? cal.data.members : template.data.members,
        vacations: (cal.data.vacations && typeof cal.data.vacations === 'object') ? cal.data.vacations : {},
        events: (cal.data.events && typeof cal.data.events === 'object') ? cal.data.events : {},
        notes: (cal.data.notes && typeof cal.data.notes === 'object') ? cal.data.notes : {},
        bands: (cal.data.bands && typeof cal.data.bands === 'object') ? cal.data.bands : {}
      } 
      : template.data;

    return {
      id: id,
      name: name,
      createdAt: cal.createdAt || template.createdAt,
      updatedAt: cal.updatedAt || template.updatedAt,
      config: config,
      data: data
    };
  },

  /**
   * Crea un workspace inicial buit o amb dades per defecte
   */
  createDefaultWorkspace() {
    const defaultId = 'cal_default';
    this.workspace = {
      activeId: defaultId,
      calendars: {
        [defaultId]: this.generateNewCalendarObject(defaultId, 'Calendari Principal Dynacast')
      }
    };
    this.save();
  },

  /**
   * Migra dades de la versió anterior mono-calendari al nou format multi-projecte
   */
  migrateOrInit() {
    let legacyData = null;
    let legacyConfig = null;
    let legacyLogo = null;

    try {
      const rawData = localStorage.getItem(this.LEGACY_DATA_KEY);
      if (rawData) legacyData = JSON.parse(rawData);

      const rawConfig = localStorage.getItem(this.LEGACY_CONFIG_KEY);
      if (rawConfig) legacyConfig = JSON.parse(rawConfig);

      legacyLogo = localStorage.getItem(this.LEGACY_LOGO_KEY) || null;
    } catch (e) {
      console.warn('Error en recuperar dades prèvies per a migració:', e);
    }

    const defaultId = 'cal_default';
    const cal = this.generateNewCalendarObject(defaultId, 'Calendari Principal Dynacast');

    if (legacyConfig) {
      cal.config = { ...cal.config, ...legacyConfig };
    }
    if (legacyLogo) {
      cal.config.customLogo = legacyLogo;
    }
    if (legacyData) {
      if (legacyData.members) cal.data.members = legacyData.members;
      if (legacyData.vacations) cal.data.vacations = legacyData.vacations;
      if (legacyData.events) cal.data.events = legacyData.events;
      if (legacyData.notes) cal.data.notes = legacyData.notes;
    }

    this.workspace = {
      activeId: defaultId,
      calendars: {
        [defaultId]: cal
      }
    };

    this.save();
  },

  /**
   * Genera l'estructura base d'un nou calendari
   */
  generateNewCalendarObject(id, name, baseConfig = null, baseData = null) {
    const now = new Date().toISOString();
    return {
      id: id,
      name: name || 'Nou Calendari',
      createdAt: now,
      updatedAt: now,
      config: baseConfig ? JSON.parse(JSON.stringify(baseConfig)) : {
        startDate: '2026-09-01',
        endDate: '2027-08-31',
        weeksPerPage: 6,
        pageSize: 'a4-landscape',
        showCutGuides: true,
        headerFirstPageOnly: true,
        highlightWednesday: false,
        showRightMonthSpine: true,
        showPageNumbers: true,
        weekendDisplay: 'full',
        equalDayWidths: false,
        weekNumberWidth: 'normal',
        fontScale: 'normal',
        weekStartDay: 1,
        language: 'ca',
        theme: 'theme-senyera',
        calendarTitle: '',
        customLogo: null,
        customDayTypes: {
          custom1: { title: '', color: '#2563eb' },
          custom2: { title: '', color: '#7c3aed' }
        }
      },
      data: baseData ? JSON.parse(JSON.stringify(baseData)) : {
        members: [
          { id: 'm1', name: 'Ana M.', color: '#3b82f6', initials: 'AM' },
          { id: 'm2', name: 'Carlos R.', color: '#10b981', initials: 'CR' },
          { id: 'm3', name: 'Lucía S.', color: '#f59e0b', initials: 'LS' },
          { id: 'm4', name: 'Javier P.', color: '#ec4899', initials: 'JP' }
        ],
        vacations: {},
        events: {},
        notes: {},
        bands: {}
      }
    };
  },

  /**
   * Guarda el workspace complet a LocalStorage
   */
  save() {
    try {
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(this.workspace));
    } catch (e) {
      console.error('Error en guardar el workspace:', e);
    }
  },

  /**
   * Retorna tots els calendaris com a array ordenat per data d'actualització
   */
  getCalendarsList() {
    if (!this.workspace || !this.workspace.calendars) return [];
    return Object.values(this.workspace.calendars)
      .filter(c => c && typeof c === 'object')
      .sort((a, b) => {
        return new Date(b.updatedAt || 0) - new Date(a.updatedAt || 0);
      });
  },

  /**
   * Retorna l'ID del calendari actiu
   */
  getActiveId() {
    return (this.workspace && this.workspace.activeId) ? this.workspace.activeId : 'cal_default';
  },

  /**
   * Retorna l'objecte complet del calendari actiu
   */
  getActiveCalendar() {
    if (!this.workspace || !this.workspace.calendars || Object.keys(this.workspace.calendars).length === 0) {
      this.createDefaultWorkspace();
    }
    let id = this.getActiveId();
    if (!id || !this.workspace.calendars[id]) {
      const firstId = Object.keys(this.workspace.calendars)[0];
      if (firstId) {
        this.workspace.activeId = firstId;
        id = firstId;
      } else {
        this.createDefaultWorkspace();
        id = this.workspace.activeId;
      }
    }
    const cal = this.workspace.calendars[id];
    return cal || this.generateNewCalendarObject('cal_default', 'Calendari Principal Dynacast');
  },

  /**
   * Canvia el calendari actiu
   */
  setActive(id) {
    if (this.workspace.calendars[id]) {
      this.workspace.activeId = id;
      this.save();
      return true;
    }
    return false;
  },

  /**
   * Crea un nou calendari amb el seu propi nom
   */
  createCalendar(name, cloneFromId = null) {
    const newId = 'cal_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7);
    let baseConfig = null;
    let baseData = null;

    if (cloneFromId && this.workspace.calendars[cloneFromId]) {
      const source = this.workspace.calendars[cloneFromId];
      baseConfig = source.config;
      baseData = source.data;
    }

    const newCal = this.generateNewCalendarObject(newId, name, baseConfig, baseData);
    this.workspace.calendars[newId] = newCal;
    this.workspace.activeId = newId;
    this.save();
    return newCal;
  },

  /**
   * Duplica un calendari existent
   */
  duplicateCalendar(id) {
    const source = this.workspace.calendars[id];
    if (!source) return null;
    const newName = `${source.name} (Còpia)`;
    return this.createCalendar(newName, id);
  },

  /**
   * Reanomena un calendari
   */
  renameCalendar(id, newName) {
    if (this.workspace.calendars[id] && newName && newName.trim()) {
      this.workspace.calendars[id].name = newName.trim();
      this.workspace.calendars[id].updatedAt = new Date().toISOString();
      this.save();
      return true;
    }
    return false;
  },

  /**
   * Elimina un calendari (impedeix eliminar si és l'únic que queda)
   */
  deleteCalendar(id) {
    const keys = Object.keys(this.workspace.calendars);
    if (keys.length <= 1) {
      alert('No es pot eliminar l\'únic calendari existent. Has de tenir com a mínim un calendari actiu.');
      return false;
    }

    if (this.workspace.calendars[id]) {
      delete this.workspace.calendars[id];
      if (this.workspace.activeId === id) {
        this.workspace.activeId = Object.keys(this.workspace.calendars)[0];
      }
      this.save();
      return true;
    }
    return false;
  },

  /**
   * Actualitza la configuració del calendari actiu
   */
  updateActiveConfig(configPartial) {
    const active = this.getActiveCalendar();
    if (active) {
      active.config = { ...active.config, ...configPartial };
      active.updatedAt = new Date().toISOString();
      this.save();
    }
  },

  /**
   * Actualitza les dades d'esdeveniments del calendari actiu
   */
  updateActiveData(dataPartial) {
    const active = this.getActiveCalendar();
    if (active) {
      active.data = { ...active.data, ...dataPartial };
      active.updatedAt = new Date().toISOString();
      this.save();
    }
  },

  /**
   * Exporta tots els calendaris del workspace a un fitxer JSON
   */
  exportWorkspaceJson() {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(this.workspace, null, 2));
    const dlAnchorElem = document.createElement('a');
    dlAnchorElem.setAttribute("href", dataStr);
    const dateStr = new Date().toISOString().split('T')[0];
    dlAnchorElem.setAttribute("download", `wallplan_workspace_backup_${dateStr}.json`);
    dlAnchorElem.click();
  },

  /**
   * Importa un workspace complet o un calendari individual
   */
  importWorkspaceJson(jsonObj) {
    if (!jsonObj) return false;

    // Format Workspace complet
    if (jsonObj.calendars && typeof jsonObj.calendars === 'object') {
      this.workspace = jsonObj;
      if (!this.workspace.activeId || !this.workspace.calendars[this.workspace.activeId]) {
        this.workspace.activeId = Object.keys(this.workspace.calendars)[0];
      }
      this.save();
      return true;
    }

    // Format Calendari Individual (ex. fitxer exportat amb botó Guardar clàssic)
    if (jsonObj.members || jsonObj.vacations || jsonObj.events) {
      const newId = 'cal_' + Date.now();
      const name = jsonObj.name || jsonObj.calendarTitle || 'Calendari Importat';
      const cal = this.generateNewCalendarObject(newId, name, jsonObj.config || null, jsonObj);
      this.workspace.calendars[newId] = cal;
      this.workspace.activeId = newId;
      this.save();
      return true;
    }

    return false;
  }
};

if (typeof window !== 'undefined') {
  window.WorkspaceManager = WorkspaceManager;
}
