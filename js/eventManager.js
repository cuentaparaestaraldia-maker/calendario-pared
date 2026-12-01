/**
 * eventManager.js
 * Gestión de miembros del equipo, vacaciones, festivos,
 * cierres de empresa y persistencia de datos (LocalStorage y JSON).
 */

const EventManager = {
  STORAGE_KEY: 'wallplan_calendar_data_v1',

  // Estado por defecto
  state: {
    members: [
      { id: 'm1', name: 'Ana M.', color: '#3b82f6', initials: 'AM' },
      { id: 'm2', name: 'Carlos R.', color: '#10b981', initials: 'CR' },
      { id: 'm3', name: 'Lucía S.', color: '#f59e0b', initials: 'LS' },
      { id: 'm4', name: 'Javier P.', color: '#ec4899', initials: 'JP' }
    ],
    // Map de dateKey ('YYYY-MM-DD') -> array de memberIds
    vacations: {},
    // Map de dateKey -> { type: 'holiday'|'closure'|'milestone', title: string }
    events: {},
    // Map de dateKey -> string (notas de texto)
    notes: {},
    // Map de dateKey -> Array<{ id: string, text: string, color: string }>
    bands: {}
  },

  // Festivos oficiales de España comunes
  HOLIDAY_PRESETS: {
    'es-nacional': [
      { date: '01-01', title: 'Año Nuevo' },
      { date: '01-06', title: 'Epifanía del Señor (Reyes)' },
      { date: '05-01', title: 'Fiesta del Trabajo' },
      { date: '08-15', title: 'Asunción de la Virgen' },
      { date: '10-12', title: 'Fiesta Nacional de España' },
      { date: '11-01', title: 'Todos los Santos' },
      { date: '12-06', title: 'Día de la Constitución Española' },
      { date: '12-08', title: 'Inmaculada Concepción' },
      { date: '12-25', title: 'Natividad del Señor' }
    ],
    'es-madrid': [
      { date: '01-01', title: 'Año Nuevo' },
      { date: '01-06', title: 'Reyes Magos' },
      { date: '05-01', title: 'Fiesta del Trabajo' },
      { date: '05-02', title: 'Fiesta de la Comunidad de Madrid' },
      { date: '05-15', title: 'San Isidro Labrador' },
      { date: '08-15', title: 'Asunción de la Virgen' },
      { date: '10-12', title: 'Fiesta Nacional' },
      { date: '11-01', title: 'Todos los Santos' },
      { date: '11-09', title: 'Ntra. Sra. de la Almudena' },
      { date: '12-06', title: 'Constitución' },
      { date: '12-08', title: 'Inmaculada' },
      { date: '12-25', title: 'Navidad' }
    ],
    'es-catalunya': [
      { date: '01-01', title: 'Cap d\'Any' },
      { date: '01-06', title: 'Reis' },
      { date: '05-01', title: 'Festa del Treball' },
      { date: '06-24', title: 'Sant Joan' },
      { date: '08-15', title: 'L\'Assumpció' },
      { date: '09-11', title: 'Diada Nacional de Catalunya' },
      { date: '10-12', title: 'Festa Nacional d\'Espanya' },
      { date: '11-01', title: 'Tots Sants' },
      { date: '12-06', title: 'Dia de la Constitució' },
      { date: '12-08', title: 'La Immaculada' },
      { date: '12-25', title: 'Nadal' },
      { date: '12-26', title: 'Sant Esteve' }
    ],
    'es-andalucia': [
      { date: '01-01', title: 'Año Nuevo' },
      { date: '01-06', title: 'Reyes' },
      { date: '02-28', title: 'Día de Andalucía' },
      { date: '05-01', title: 'Día del Trabajo' },
      { date: '08-15', title: 'Asunción de la Virgen' },
      { date: '10-12', title: 'Fiesta Nacional' },
      { date: '11-01', title: 'Todos los Santos' },
      { date: '12-06', title: 'Constitución' },
      { date: '12-08', title: 'Inmaculada' },
      { date: '12-25', title: 'Navidad' }
    ],
    'es-valencia': [
      { date: '01-01', title: 'Cap d\'Any' },
      { date: '01-06', title: 'Reis' },
      { date: '03-19', title: 'Sant Josep' },
      { date: '05-01', title: 'Festa del Treball' },
      { date: '06-24', title: 'Sant Joan' },
      { date: '08-15', title: 'L\'Assumpció' },
      { date: '10-09', title: 'Dia de la Comunitat Valenciana' },
      { date: '10-12', title: 'Festa Nacional' },
      { date: '11-01', title: 'Tots Sants' },
      { date: '12-06', title: 'Constitució' },
      { date: '12-08', title: 'Immaculada' },
      { date: '12-25', title: 'Nadal' }
    ],
    'es-paisvasco': [
      { date: '01-01', title: 'Año Nuevo' },
      { date: '01-06', title: 'Reyes' },
      { date: '05-01', title: 'Fiesta del Trabajo' },
      { date: '07-25', title: 'Santiago Apóstol' },
      { date: '08-15', title: 'Asunción' },
      { date: '10-12', title: 'Fiesta Nacional' },
      { date: '11-01', title: 'Todos los Santos' },
      { date: '12-06', title: 'Constitución' },
      { date: '12-08', title: 'Inmaculada' },
      { date: '12-25', title: 'Navidad' }
    ]
  },

  init() {
    this.loadFromStorage();
    // Precargar vacaciones de ejemplo para miembros iniciales si está vacío
    if (Object.keys(this.state.vacations).length === 0 && this.state.members.length >= 3) {
      this.applyVacationRange('m1', '2026-09-14', '2026-09-18');
      this.applyVacationRange('m2', '2026-10-05', '2026-10-09');
      this.addSingleDayVacation('m3', '2026-09-25');
      this.addSingleDayVacation('m3', '2026-10-02');
    }
  },

  /* Miembros del equipo */
  getMembers() {
    return this.state.members;
  },

  getMember(id) {
    return this.state.members.find(m => m.id === id);
  },

  addMember(name, color) {
    if (!name.trim()) return null;
    
    // Generar iniciales
    const parts = name.trim().split(' ');
    const initials = parts.length > 1 
      ? (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
      : name.trim().substring(0, 2).toUpperCase();

    const newMember = {
      id: 'm_' + Date.now() + '_' + Math.floor(Math.random() * 1000),
      name: name.trim(),
      color: color || '#3b82f6',
      initials: initials
    };

    this.state.members.push(newMember);
    this.saveToStorage();
    return newMember;
  },

  updateMemberColor(id, newColor) {
    const member = this.getMember(id);
    if (member) {
      member.color = newColor;
      this.saveToStorage();
      return true;
    }
    return false;
  },

  updateMemberName(id, newName) {
    const member = this.getMember(id);
    if (member && newName.trim()) {
      member.name = newName.trim();
      const parts = member.name.split(' ');
      member.initials = parts.length > 1 
        ? (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
        : member.name.substring(0, 2).toUpperCase();
      this.saveToStorage();
      return true;
    }
    return false;
  },

  removeMember(id) {
    this.state.members = this.state.members.filter(m => m.id !== id);
    // Limpiar vacaciones asignadas a este miembro
    Object.keys(this.state.vacations).forEach(dateKey => {
      this.state.vacations[dateKey] = this.state.vacations[dateKey].filter(mId => mId !== id);
      if (this.state.vacations[dateKey].length === 0) {
        delete this.state.vacations[dateKey];
      }
    });
    this.saveToStorage();
  },

  /* Vacaciones */
  getDayVacations(dateKey) {
    const memberIds = this.state.vacations[dateKey] || [];
    return memberIds.map(id => this.getMember(id)).filter(Boolean);
  },

  getMemberVacationDays(memberId) {
    const dates = [];
    Object.keys(this.state.vacations).forEach(dateKey => {
      if (this.state.vacations[dateKey].includes(memberId)) {
        dates.push(dateKey);
      }
    });
    return dates.sort();
  },

  addSingleDayVacation(memberId, dateKey) {
    if (!this.state.vacations[dateKey]) {
      this.state.vacations[dateKey] = [];
    }
    if (!this.state.vacations[dateKey].includes(memberId)) {
      this.state.vacations[dateKey].push(memberId);
      this.saveToStorage();
      return true;
    }
    return false;
  },

  removeDayVacation(memberId, dateKey) {
    if (this.state.vacations[dateKey]) {
      this.state.vacations[dateKey] = this.state.vacations[dateKey].filter(id => id !== memberId);
      if (this.state.vacations[dateKey].length === 0) {
        delete this.state.vacations[dateKey];
      }
      this.saveToStorage();
      return true;
    }
    return false;
  },

  clearMemberVacations(memberId) {
    Object.keys(this.state.vacations).forEach(dateKey => {
      this.state.vacations[dateKey] = this.state.vacations[dateKey].filter(id => id !== memberId);
      if (this.state.vacations[dateKey].length === 0) {
        delete this.state.vacations[dateKey];
      }
    });
    this.saveToStorage();
  },

  toggleMemberVacation(dateKey, memberId) {
    if (!this.state.vacations[dateKey]) {
      this.state.vacations[dateKey] = [];
    }

    const index = this.state.vacations[dateKey].indexOf(memberId);
    if (index > -1) {
      this.state.vacations[dateKey].splice(index, 1);
      if (this.state.vacations[dateKey].length === 0) {
        delete this.state.vacations[dateKey];
      }
    } else {
      this.state.vacations[dateKey].push(memberId);
    }

    this.saveToStorage();
  },

  setDayVacations(dateKey, memberIds) {
    if (!memberIds || memberIds.length === 0) {
      delete this.state.vacations[dateKey];
    } else {
      this.state.vacations[dateKey] = [...memberIds];
    }
    this.saveToStorage();
  },

  applyVacationRange(memberId, startDateStr, endDateStr, skipWeekends = true) {
    const start = CalendarEngine.parseDateKey(startDateStr);
    const end = CalendarEngine.parseDateKey(endDateStr);

    const curr = new Date(start);
    while (curr <= end) {
      const dayOfWeek = curr.getDay(); // 0 domingo, 6 sabado
      const isWeekend = (dayOfWeek === 0 || dayOfWeek === 6);

      if (!skipWeekends || !isWeekend) {
        const dateKey = CalendarEngine.formatDateKey(curr);
        if (!this.state.vacations[dateKey]) {
          this.state.vacations[dateKey] = [];
        }
        if (!this.state.vacations[dateKey].includes(memberId)) {
          this.state.vacations[dateKey].push(memberId);
        }
      }
      curr.setDate(curr.getDate() + 1);
    }

    this.saveToStorage();
  },

  /* Eventos (Festivos, Cierres, Hitos) */
  getDayEvent(dateKey) {
    return this.state.events[dateKey] || null;
  },

  setDayEvent(dateKey, type, title) {
    if (!type || type === 'workday') {
      delete this.state.events[dateKey];
    } else {
      this.state.events[dateKey] = { type, title: title || (type === 'holiday' ? 'Festivo' : 'Cierre') };
    }
    this.saveToStorage();
  },

  removeEvent(dateKey) {
    delete this.state.events[dateKey];
    this.saveToStorage();
  },

  clearAllEvents() {
    this.state.events = {};
    this.saveToStorage();
  },

  loadPresetHolidays(presetKey, startYear, endYear) {
    const template = this.HOLIDAY_PRESETS[presetKey];
    if (!template) return;

    for (let y = startYear; y <= endYear; y++) {
      template.forEach(item => {
        const dateKey = `${y}-${item.date}`;
        this.state.events[dateKey] = {
          type: 'holiday',
          title: item.title
        };
      });
    }

    this.saveToStorage();
  },

  /* Notas de texto / Hitos */
  getDayNote(dateKey) {
    return this.state.notes[dateKey] || '';
  },

  setDayNote(dateKey, note) {
    if (!note || !note.trim()) {
      delete this.state.notes[dateKey];
    } else {
      this.state.notes[dateKey] = note.trim();
    }
    this.saveToStorage();
  },

  /* Bandas de color personalizadas (rectángulo debajo del número del día) */
  getDayBands(dateKey) {
    if (!this.state.bands || !Array.isArray(this.state.bands[dateKey])) {
      return [];
    }
    return this.state.bands[dateKey];
  },

  addDayBand(dateKey, text, color = '#0ea5e9') {
    if (!dateKey || !text || !text.trim()) return null;
    if (!this.state.bands) this.state.bands = {};
    if (!Array.isArray(this.state.bands[dateKey])) {
      this.state.bands[dateKey] = [];
    }
    const band = {
      id: 'b_' + Date.now() + '_' + Math.floor(Math.random() * 1000),
      text: text.trim(),
      color: color || '#0ea5e9'
    };
    this.state.bands[dateKey].push(band);
    this.saveToStorage();
    return band;
  },

  removeDayBand(dateKey, bandId) {
    if (!this.state.bands || !Array.isArray(this.state.bands[dateKey])) return false;
    this.state.bands[dateKey] = this.state.bands[dateKey].filter(b => b.id !== bandId);
    if (this.state.bands[dateKey].length === 0) {
      delete this.state.bands[dateKey];
    }
    this.saveToStorage();
    return true;
  },

  clearDayBands(dateKey) {
    if (this.state.bands && this.state.bands[dateKey]) {
      delete this.state.bands[dateKey];
      this.saveToStorage();
    }
  },

  /* Persistencia sincronizada con WorkspaceManager */
  saveToStorage() {
    try {
      if (typeof WorkspaceManager !== 'undefined' && WorkspaceManager.updateActiveData) {
        WorkspaceManager.updateActiveData(this.state);
      }
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(this.state));
    } catch (e) {
      console.warn('No se pudo guardar en LocalStorage:', e);
    }
  },

  loadFromStorage() {
    try {
      if (typeof WorkspaceManager !== 'undefined' && WorkspaceManager.getActiveCalendar) {
        const active = WorkspaceManager.getActiveCalendar();
        if (active && active.data) {
          this.state = {
            members: Array.isArray(active.data.members) ? active.data.members : this.state.members,
            vacations: active.data.vacations || {},
            events: active.data.events || {},
            notes: active.data.notes || {},
            bands: active.data.bands || {}
          };
          return;
        }
      }

      const data = localStorage.getItem(this.STORAGE_KEY);
      if (data) {
        const parsed = JSON.parse(data);
        this.state = {
          members: parsed.members || this.state.members,
          vacations: parsed.vacations || {},
          events: parsed.events || {},
          notes: parsed.notes || {},
          bands: parsed.bands || {}
        };
      }
    } catch (e) {
      console.warn('Error al cargar datos de LocalStorage:', e);
    }
  },

  loadFromActiveCalendar(activeCal) {
    if (activeCal && activeCal.data) {
      const members = (Array.isArray(activeCal.data.members) && activeCal.data.members.length > 0)
        ? activeCal.data.members
        : [
            { id: 'm1', name: 'Ana M.', color: '#3b82f6', initials: 'AM' },
            { id: 'm2', name: 'Carlos R.', color: '#10b981', initials: 'CR' },
            { id: 'm3', name: 'Lucía S.', color: '#f59e0b', initials: 'LS' },
            { id: 'm4', name: 'Javier P.', color: '#ec4899', initials: 'JP' }
          ];
      this.state = {
        members: members,
        vacations: (activeCal.data.vacations && typeof activeCal.data.vacations === 'object') ? activeCal.data.vacations : {},
        events: (activeCal.data.events && typeof activeCal.data.events === 'object') ? activeCal.data.events : {},
        notes: (activeCal.data.notes && typeof activeCal.data.notes === 'object') ? activeCal.data.notes : {},
        bands: (activeCal.data.bands && typeof activeCal.data.bands === 'object') ? activeCal.data.bands : {}
      };
    }
  },

  exportToJson() {
    return JSON.stringify(this.state, null, 2);
  },

  importFromJson(jsonString) {
    try {
      const parsed = JSON.parse(jsonString);
      if (parsed && typeof parsed === 'object') {
        this.state = {
          members: Array.isArray(parsed.members) ? parsed.members : [],
          vacations: parsed.vacations || {},
          events: parsed.events || {},
          notes: parsed.notes || {},
          bands: parsed.bands || {}
        };
        this.saveToStorage();
        return true;
      }
    } catch (e) {
      console.error('Error importando JSON:', e);
    }
    return false;
  }
};
