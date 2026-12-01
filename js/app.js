/**
 * app.js
 * Controlador principal de la aplicación WallPlan.
 * Vinculación de eventos de la UI, modales, zoom, guardado y renderizado en vivo.
 */

document.addEventListener('DOMContentLoaded', () => {
  try {
    // Inicializar gestor de workspaces y proyectos
    const initialCalendar = (typeof WorkspaceManager !== 'undefined' && WorkspaceManager.init)
      ? WorkspaceManager.init()
      : null;

    if (initialCalendar && typeof EventManager !== 'undefined' && EventManager.loadFromActiveCalendar) {
      EventManager.loadFromActiveCalendar(initialCalendar);
    }

    const activeCfg = (initialCalendar && initialCalendar.config) ? initialCalendar.config : {};

    // Estado global de la aplicación cargado desde el proyecto activo
    const state = {
      startDate: activeCfg.startDate || '2026-09-01',
      endDate: activeCfg.endDate || '2027-08-31',
      weeksPerPage: activeCfg.weeksPerPage || 6,
      pageSize: activeCfg.pageSize || 'a4-landscape',
      showCutGuides: activeCfg.showCutGuides !== false,
      headerFirstPageOnly: activeCfg.headerFirstPageOnly !== false,
      highlightWednesday: activeCfg.highlightWednesday === true,
      showRightMonthSpine: activeCfg.showRightMonthSpine !== false,
      showPageNumbers: activeCfg.showPageNumbers !== false,
      weekendDisplay: activeCfg.weekendDisplay || 'full',
      equalDayWidths: activeCfg.equalDayWidths === true,
      weekNumberWidth: activeCfg.weekNumberWidth || 'normal',
      fontScale: activeCfg.fontScale || 'normal',
      weekStartDay: activeCfg.weekStartDay !== undefined ? activeCfg.weekStartDay : 1,
      language: activeCfg.language || 'ca',
      theme: activeCfg.theme || 'theme-senyera',
      calendarTitle: activeCfg.calendarTitle || '',
      customLogo: activeCfg.customLogo || null,
      customDayTypes: {
        custom1: {
          title: (activeCfg.customDayTypes && activeCfg.customDayTypes.custom1 && activeCfg.customDayTypes.custom1.title) || '',
          color: (activeCfg.customDayTypes && activeCfg.customDayTypes.custom1 && activeCfg.customDayTypes.custom1.color) || '#2563eb'
        },
        custom2: {
          title: (activeCfg.customDayTypes && activeCfg.customDayTypes.custom2 && activeCfg.customDayTypes.custom2.title) || '',
          color: (activeCfg.customDayTypes && activeCfg.customDayTypes.custom2 && activeCfg.customDayTypes.custom2.color) || '#7c3aed'
        }
      },
      viewMode: 'continuous', // 'continuous' o 'pages'
      zoomLevel: 1.0,
      selectedDayKey: null
    };

    // Variables de control de modales de workspace
    let formModalMode = 'create'; // 'create' o 'rename'
    let formModalTargetId = null;

  // Referencias DOM
  const dom = {
    // Workspace Controls en Header
    headerWorkspaceSelect: document.getElementById('headerWorkspaceSelect'),
    headerActiveCalName: document.getElementById('headerActiveCalName'),
    btnOpenWorkspaceModal: document.getElementById('btnOpenWorkspaceModal'),
    btnHeaderNewCal: document.getElementById('btnHeaderNewCal'),

    // Workspace Modal (Els Meus Calendaris)
    workspaceModal: document.getElementById('workspaceModal'),
    btnCloseWorkspaceModal: document.getElementById('btnCloseWorkspaceModal'),
    btnDoneWorkspaceModal: document.getElementById('btnDoneWorkspaceModal'),
    btnCreateNewCalendar: document.getElementById('btnCreateNewCalendar'),
    btnExportWorkspace: document.getElementById('btnExportWorkspace'),
    inputImportWorkspace: document.getElementById('inputImportWorkspace'),
    workspaceCalendarGrid: document.getElementById('workspaceCalendarGrid'),

    // Calendar Form Modal (Crear / Reanomenar)
    calendarFormModal: document.getElementById('calendarFormModal'),
    calendarFormIcon: document.getElementById('calendarFormIcon'),
    calendarFormTitle: document.getElementById('calendarFormTitle'),
    calendarFormSubtitle: document.getElementById('calendarFormSubtitle'),
    calendarFormNameInput: document.getElementById('calendarFormNameInput'),
    calendarFormTemplateGroup: document.getElementById('calendarFormTemplateGroup'),
    btnCloseCalendarFormModal: document.getElementById('btnCloseCalendarFormModal'),
    btnCancelCalendarForm: document.getElementById('btnCancelCalendarForm'),
    btnSaveCalendarForm: document.getElementById('btnSaveCalendarForm'),

    // Inputs & Presets
    startDate: document.getElementById('startDate'),
    endDate: document.getElementById('endDate'),
    weeksPerPage: document.getElementById('weeksPerPage'),
    pageSize: document.getElementById('pageSize'),
    fontScale: document.getElementById('fontScale'),
    equalDayWidths: document.getElementById('equalDayWidths'),
    weekNumberWidth: document.getElementById('weekNumberWidth'),
    showCutGuides: document.getElementById('showCutGuides'),
    headerFirstPageOnly: document.getElementById('headerFirstPageOnly'),
    highlightWednesday: document.getElementById('highlightWednesday'),
    showRightMonthSpine: document.getElementById('showRightMonthSpine'),
    showPageNumbers: document.getElementById('showPageNumbers'),
    weekendDisplay: document.getElementById('weekendDisplay'),
    weekStartDay: document.getElementById('weekStartDay'),
    calendarLanguage: document.getElementById('calendarLanguage'),
    calendarTitle: document.getElementById('calendarTitle'),
    inputCustomLogo: document.getElementById('inputCustomLogo'),
    btnResetLogo: document.getElementById('btnResetLogo'),
    logoPreviewPlaceholder: document.getElementById('logoPreviewPlaceholder'),
    logoPreviewImg: document.getElementById('logoPreviewImg'),
    presetChips: document.querySelectorAll('.chip[data-preset]'),

    // Theme Picker
    themeOptions: document.querySelectorAll('.theme-option'),

    // View Toggles
    viewContinuousBtn: document.getElementById('viewContinuousBtn'),
    viewPagesBtn: document.getElementById('viewPagesBtn'),
    pageCountBadge: document.getElementById('pageCountBadge'),

    // Zoom Controls
    btnZoomOut: document.getElementById('btnZoomOut'),
    btnZoomIn: document.getElementById('btnZoomIn'),
    btnResetZoom: document.getElementById('btnResetZoom'),
    zoomLevelText: document.getElementById('zoomLevelText'),

    // Export & Print
    btnPrint: document.getElementById('btnPrint'),
    btnExportJson: document.getElementById('btnExportJson'),
    inputImportJson: document.getElementById('inputImportJson'),

    // Members DOM
    newMemberName: document.getElementById('newMemberName'),
    newMemberColor: document.getElementById('newMemberColor'),
    btnAddMember: document.getElementById('btnAddMember'),
    membersList: document.getElementById('membersList'),
    vacationMemberSelect: document.getElementById('vacationMemberSelect'),
    vacationModeRadios: document.querySelectorAll('input[name="vacationModeRadio"]'),
    vacationRangeContainer: document.getElementById('vacationRangeContainer'),
    vacationSingleContainer: document.getElementById('vacationSingleContainer'),
    vacationStart: document.getElementById('vacationStart'),
    vacationEnd: document.getElementById('vacationEnd'),
    vacationSingleDate: document.getElementById('vacationSingleDate'),
    vacationSkipWeekends: document.getElementById('vacationSkipWeekends'),
    btnApplyVacationRange: document.getElementById('btnApplyVacationRange'),
    btnApplyVacationSingle: document.getElementById('btnApplyVacationSingle'),
    vacationsSummaryList: document.getElementById('vacationsSummaryList'),

    // Holidays & Closures DOM
    holidayPresetSelect: document.getElementById('holidayPresetSelect'),
    btnLoadPresetHolidays: document.getElementById('btnLoadPresetHolidays'),
    customDay1Color: document.getElementById('customDay1Color'),
    customDay1Title: document.getElementById('customDay1Title'),
    btnClearCustomDay1: document.getElementById('btnClearCustomDay1'),
    customDay2Color: document.getElementById('customDay2Color'),
    customDay2Title: document.getElementById('customDay2Title'),
    btnClearCustomDay2: document.getElementById('btnClearCustomDay2'),
    eventDate: document.getElementById('eventDate'),
    eventTitle: document.getElementById('eventTitle'),
    eventType: document.getElementById('eventType'),
    btnAddEvent: document.getElementById('btnAddEvent'),
    bandDate: document.getElementById('bandDate'),
    bandColor: document.getElementById('bandColor'),
    bandText: document.getElementById('bandText'),
    btnAddBand: document.getElementById('btnAddBand'),
    bandsList: document.getElementById('bandsList'),
    eventsList: document.getElementById('eventsList'),
    eventCountBadge: document.getElementById('eventCountBadge'),
    btnClearAllEvents: document.getElementById('btnClearAllEvents'),

    // Workspace & Calendar Root
    calendarRoot: document.getElementById('calendarRoot'),
    calendarPeriodLabel: document.getElementById('calendarPeriodLabel'),
    calendarTotalWeeks: document.getElementById('calendarTotalWeeks'),
    calendarPageCountInfo: document.getElementById('calendarPageCountInfo'),

    // Day Modal DOM
    dayModal: document.getElementById('dayModal'),
    modalDayTitle: document.getElementById('modalDayTitle'),
    modalDaySubtitle: document.getElementById('modalDaySubtitle'),
    btnModalClose: document.getElementById('btnModalClose'),
    btnModalCancel: document.getElementById('btnModalCancel'),
    btnModalSave: document.getElementById('btnModalSave'),
    btnModalDeleteDayEvents: document.getElementById('btnModalDeleteDayEvents'),
    dayStatusRadios: document.querySelectorAll('input[name="dayStatusRadio"]'),
    modalToggleCustom1: document.getElementById('modalToggleCustom1'),
    modalCustom1Dot: document.getElementById('modalCustom1Dot'),
    modalCustom1Name: document.getElementById('modalCustom1Name'),
    modalToggleCustom2: document.getElementById('modalToggleCustom2'),
    modalCustom2Dot: document.getElementById('modalCustom2Dot'),
    modalCustom2Name: document.getElementById('modalCustom2Name'),
    holidayNameGroup: document.getElementById('holidayNameGroup'),
    modalHolidayName: document.getElementById('modalHolidayName'),
    modalMembersVacationList: document.getElementById('modalMembersVacationList'),
    modalDayNote: document.getElementById('modalDayNote'),
    modalBandsList: document.getElementById('modalBandsList'),
    modalBandColor: document.getElementById('modalBandColor'),
    modalBandText: document.getElementById('modalBandText'),
    btnModalAddBand: document.getElementById('btnModalAddBand'),

    // Tabs
    tabButtons: document.querySelectorAll('.tab-btn'),
    tabPanes: document.querySelectorAll('.tab-pane'),

    // Toast
    toastNotification: document.getElementById('toastNotification')
  };

  /**
   * Muestra un mensaje flotante Toast
   */
  function showToast(message) {
    dom.toastNotification.textContent = message;
    dom.toastNotification.classList.add('show');
    setTimeout(() => {
      dom.toastNotification.classList.remove('show');
    }, 2500);
  }

  /**
   * Aplica dinámicamente la regla @page CSS para que el navegador y la impresora
   * configuren automáticamente el tamaño de papel seleccionado (A3 / A4 / Landscape / Portrait)
   */
  function applyDynamicPageSize(pageSize, weeksPerPageInput = null, fontScaleInput = null) {
    let styleTag = document.getElementById('dynamic-page-size-style');
    if (!styleTag) {
      styleTag = document.createElement('style');
      styleTag.id = 'dynamic-page-size-style';
      document.head.appendChild(styleTag);
    }

    let pageKeyword = 'A4 landscape';
    let widthMm = 297;
    let heightMm = 210;
    let availableHeightMm = 170; // Espacio vertical seguro reservado para las semanas

    const weeksCount = parseInt(weeksPerPageInput || (typeof state !== 'undefined' && state && state.weeksPerPage) || 6, 10) || 6;
    const fontScaleChoice = fontScaleInput || (typeof state !== 'undefined' && state && state.fontScale) || 'normal';

    let fontMultiplier = 1.0;
    if (fontScaleChoice === 'compact') fontMultiplier = 0.85;
    else if (fontScaleChoice === 'large') fontMultiplier = 1.15;
    else if (fontScaleChoice === 'huge') fontMultiplier = 1.30;

    switch (pageSize) {
      case 'a3-landscape':
        pageKeyword = 'A3 landscape';
        widthMm = 420;
        heightMm = 297;
        availableHeightMm = 246;
        break;
      case 'a3-portrait':
        pageKeyword = 'A3 portrait';
        widthMm = 297;
        heightMm = 420;
        availableHeightMm = 360;
        break;
      case 'a4-portrait':
        pageKeyword = 'A4 portrait';
        widthMm = 210;
        heightMm = 297;
        availableHeightMm = 246;
        break;
      case 'a4-landscape':
      default:
        pageKeyword = 'A4 landscape';
        widthMm = 297;
        heightMm = 210;
        availableHeightMm = 170;
        break;
    }

    const rowHeightMm = (availableHeightMm / weeksCount).toFixed(2);
    const rH = parseFloat(rowHeightMm);

    // Tipografía base según la altura de fila, escalada por la preferencia de usuario
    let baseDayNumPt, baseWeekNumPt, baseSpineLetterPt, baseWeekendNumPt;
    if (rH >= 50) {
      baseDayNumPt = 68;
      baseWeekNumPt = 82;
      baseSpineLetterPt = 34;
      baseWeekendNumPt = 30;
    } else if (rH >= 35) {
      baseDayNumPt = 54;
      baseWeekNumPt = 68;
      baseSpineLetterPt = 28;
      baseWeekendNumPt = 24;
    } else if (rH >= 25) {
      baseDayNumPt = 44;
      baseWeekNumPt = 58;
      baseSpineLetterPt = 24;
      baseWeekendNumPt = 22;
    } else if (rH >= 18) {
      baseDayNumPt = 32;
      baseWeekNumPt = 44;
      baseSpineLetterPt = 17;
      baseWeekendNumPt = 16;
    } else {
      baseDayNumPt = 22;
      baseWeekNumPt = 28;
      baseSpineLetterPt = 12;
      baseWeekendNumPt = 11;
    }

    const dayNumPt = Math.round(baseDayNumPt * fontMultiplier);
    const weekNumPt = Math.round(baseWeekNumPt * fontMultiplier);
    const weekendNumPt = Math.round(baseWeekendNumPt * fontMultiplier);
    const spineLetterPt = Math.round(baseSpineLetterPt * Math.min(1.15, fontMultiplier));

    document.documentElement.style.setProperty('--font-scale', fontMultiplier);

    // El estándar CSS Paged Media prohíbe "!important" en reglas @page.
    // Poner !important hace que Chrome/Edge descarten la directiva y usen el tamaño de papel A4 por defecto.
    styleTag.innerHTML = `
      @page {
        size: ${pageKeyword};
        size: ${widthMm}mm ${heightMm}mm;
        margin: 0;
      }
      @media print {
        :root {
          --print-row-height: ${rowHeightMm}mm;
          --print-day-num-size: ${dayNumPt}pt;
          --print-week-num-size: ${weekNumPt}pt;
          --print-spine-letter-size: ${spineLetterPt}pt;
          --print-weekend-num-size: ${weekendNumPt}pt;
        }
        html, body {
          width: ${widthMm}mm !important;
          min-width: ${widthMm}mm !important;
        }
        .calendar-page {
          width: ${widthMm}mm !important;
          max-width: ${widthMm}mm !important;
          min-height: ${heightMm}mm !important;
          height: ${heightMm}mm !important;
          page-break-after: always !important;
          break-after: page !important;
          page-break-inside: avoid !important;
          break-inside: avoid !important;
        }
        .calendar-page:last-child {
          page-break-after: avoid !important;
          break-after: avoid !important;
        }
        .week-row {
          height: ${rowHeightMm}mm !important;
          min-height: ${rowHeightMm}mm !important;
          max-height: ${rowHeightMm}mm !important;
          page-break-inside: avoid !important;
          break-inside: avoid !important;
        }
        .td-week-number {
          height: ${rowHeightMm}mm !important;
          max-height: ${rowHeightMm}mm !important;
        }
        .td-day {
          height: ${rowHeightMm}mm !important;
          max-height: ${rowHeightMm}mm !important;
        }
        .day-cell-inner {
          min-height: ${rowHeightMm}mm !important;
          max-height: ${rowHeightMm}mm !important;
        }
        .day-number-giant {
          font-size: ${dayNumPt}pt !important;
        }
        .td-day.td-weekend .day-number-giant {
          font-size: ${weekendNumPt}pt !important;
        }
        .week-num-val {
          font-size: ${weekNumPt}pt !important;
        }
        .spine-letter {
          font-size: calc(${spineLetterPt}pt * var(--spine-fit, 1)) !important;
        }
      }
      @media screen {
        :root {
          --page-width: ${widthMm}mm;
          --page-height: ${heightMm}mm;
        }
        body[data-page-size="${pageSize}"] .calendar-container.pages-view .calendar-page {
          width: ${widthMm}mm !important;
          min-height: ${heightMm}mm !important;
          max-width: ${widthMm}mm !important;
        }
      }
    `;

    document.body.setAttribute('data-page-size', pageSize);
    document.body.setAttribute('data-weeks-per-page', weeksCount);
  }

  /**
   * Calcula un color de texto legible (blanco o negro) según la luminosidad del fondo hex
   */
  function getContrastColor(hexColor) {
    if (!hexColor || typeof hexColor !== 'string' || !hexColor.startsWith('#') || hexColor.length < 7) {
      return '#ffffff';
    }
    const r = parseInt(hexColor.slice(1, 3), 16);
    const g = parseInt(hexColor.slice(3, 5), 16);
    const b = parseInt(hexColor.slice(5, 7), 16);
    const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    return luminance > 0.62 ? '#0f172a' : '#ffffff';
  }

  /**
   * Aplica las variables CSS para los tipos de día personalizados
   */
  function syncCustomDayTypesStyles() {
    const c1 = (state.customDayTypes && state.customDayTypes.custom1) ? state.customDayTypes.custom1 : { color: '#2563eb' };
    const c2 = (state.customDayTypes && state.customDayTypes.custom2) ? state.customDayTypes.custom2 : { color: '#7c3aed' };
    document.documentElement.style.setProperty('--custom1-bg', c1.color || '#2563eb');
    document.documentElement.style.setProperty('--custom1-fg', getContrastColor(c1.color || '#2563eb'));
    document.documentElement.style.setProperty('--custom2-bg', c2.color || '#7c3aed');
    document.documentElement.style.setProperty('--custom2-fg', getContrastColor(c2.color || '#7c3aed'));
  }

  /**
   * Sincroniza la UI de tipos de día personalizados en el dashboard, selector y modal de día
   */
  function syncCustomDayTypesUI() {
    const types = state.customDayTypes || {
      custom1: { title: '', color: '#2563eb' },
      custom2: { title: '', color: '#7c3aed' }
    };
    const c1 = types.custom1 || { title: '', color: '#2563eb' };
    const c2 = types.custom2 || { title: '', color: '#7c3aed' };

    if (dom.customDay1Color) dom.customDay1Color.value = c1.color || '#2563eb';
    if (dom.customDay1Title) dom.customDay1Title.value = c1.title || '';
    if (dom.btnClearCustomDay1) dom.btnClearCustomDay1.style.display = (c1.title && c1.title.trim()) ? 'inline-flex' : 'none';

    if (dom.customDay2Color) dom.customDay2Color.value = c2.color || '#7c3aed';
    if (dom.customDay2Title) dom.customDay2Title.value = c2.title || '';
    if (dom.btnClearCustomDay2) dom.btnClearCustomDay2.style.display = (c2.title && c2.title.trim()) ? 'inline-flex' : 'none';

    // Actualizar opciones en el <select id="eventType">
    if (dom.eventType) {
      const prevVal = dom.eventType.value;
      let opts = `
        <option value="holiday">🎉 Festivo Oficial</option>
        <option value="closure">🏢 Cierre de Empresa / Vacaciones colectivas</option>
        <option value="milestone">🚩 Hito / Entrega / Fecha Clave</option>
      `;
      if (c1.title && c1.title.trim()) {
        opts += `<option value="custom1">🎨 ${c1.title.trim()}</option>`;
      }
      if (c2.title && c2.title.trim()) {
        opts += `<option value="custom2">🎨 ${c2.title.trim()}</option>`;
      }
      dom.eventType.innerHTML = opts;
      if (Array.from(dom.eventType.options).some(o => o.value === prevVal)) {
        dom.eventType.value = prevVal;
      }
    }

    // Actualizar tarjetas en el modal de día (#dayModal)
    if (dom.modalToggleCustom1) {
      const active1 = !!(c1.title && c1.title.trim());
      dom.modalToggleCustom1.style.display = active1 ? '' : 'none';
      if (active1) {
        if (dom.modalCustom1Dot) dom.modalCustom1Dot.style.backgroundColor = c1.color || '#2563eb';
        if (dom.modalCustom1Name) dom.modalCustom1Name.textContent = c1.title.trim();
      }
    }
    if (dom.modalToggleCustom2) {
      const active2 = !!(c2.title && c2.title.trim());
      dom.modalToggleCustom2.style.display = active2 ? '' : 'none';
      if (active2) {
        if (dom.modalCustom2Dot) dom.modalCustom2Dot.style.backgroundColor = c2.color || '#7c3aed';
        if (dom.modalCustom2Name) dom.modalCustom2Name.textContent = c2.title.trim();
      }
    }

    syncCustomDayTypesStyles();
  }

  /**
   * Actualiza y re-renderiza el calendario completo
   */
  function updateCalendar() {
    // Sincronizar y persistir la configuración en el proyecto activo
    if (typeof WorkspaceManager !== 'undefined' && WorkspaceManager.updateActiveConfig) {
      WorkspaceManager.updateActiveConfig(state);
    }

    syncCustomDayTypesStyles();

    // Aplicar regla @page dinámica para tamaño de papel de impresión, altura de semanas y escala tipográfica
    applyDynamicPageSize(state.pageSize, state.weeksPerPage, state.fontScale);

    // Generar flujo de semanas continuas
    const weeks = CalendarEngine.generateContinuousWeeks(
      state.startDate,
      state.endDate,
      {
        weekStartDay: state.weekStartDay,
        weekendDisplay: state.weekendDisplay,
        language: state.language
      }
    );

    // Calcular páginas
    const pages = CalendarEngine.paginateWeeks(weeks, state.weeksPerPage);

    // Actualizar badges informativos de la barra superior
    dom.pageCountBadge.textContent = `${pages.length} págs`;
    dom.calendarTotalWeeks.textContent = `${weeks.length} Semanas continuas`;
    dom.calendarPageCountInfo.textContent = `${pages.length} Páginas ${state.pageSize.replace('-', ' ').toUpperCase()}`;

    const startD = CalendarEngine.parseDateKey(state.startDate);
    const endD = CalendarEngine.parseDateKey(state.endDate);
    const locale = CalendarEngine.getLocale(state.language);
    dom.calendarPeriodLabel.textContent = `${locale.months[startD.getMonth()]} ${startD.getFullYear()} – ${locale.months[endD.getMonth()]} ${endD.getFullYear()}`;

    // Renderizar con PrintManager
    PrintManager.render(dom.calendarRoot, weeks, state);

    let bodyClasses = [state.theme];
    if (state.equalDayWidths) bodyClasses.push('equal-weekends');
    if (state.weekNumberWidth && state.weekNumberWidth !== 'normal') {
      bodyClasses.push('week-col-' + state.weekNumberWidth);
    }
    if (state.showRightMonthSpine === false) bodyClasses.push('no-month-spine');
    document.body.className = bodyClasses.join(' ');
    document.body.setAttribute('data-font-scale', state.fontScale || 'normal');
    document.body.setAttribute('data-week-col', state.weekNumberWidth || 'normal');

    // Aplicar escala de zoom
    dom.calendarRoot.style.transform = `scale(${state.zoomLevel})`;

    // Re-vincular clics en celdas de días
    attachDayClickListeners();
  }

  /**
   * Vincula el clic sobre cualquier celda de día para abrir el inspector
   */
  function attachDayClickListeners() {
    const dayCells = dom.calendarRoot.querySelectorAll('.td-day');
    dayCells.forEach(cell => {
      cell.addEventListener('click', () => {
        const dateKey = cell.getAttribute('data-date');
        if (dateKey) {
          openDayModal(dateKey);
        }
      });
    });
  }

  /**
   * Abre y prepara el modal de edición de un día
   */
  function openDayModal(dateKey) {
    state.selectedDayKey = dateKey;
    syncCustomDayTypesUI();
    const dateObj = CalendarEngine.parseDateKey(dateKey);
    const locale = CalendarEngine.getLocale(state.language);
    const dayOfWeekName = locale.days[dateObj.getDay() === 0 ? 6 : dateObj.getDay() - 1];
    const monthName = locale.months[dateObj.getMonth()];
    const isoWeek = CalendarEngine.getISOWeekNumber(dateObj);

    dom.modalDayTitle.textContent = `${dayOfWeekName} ${dateObj.getDate()} de ${monthName}, ${dateObj.getFullYear()}`;
    dom.modalDaySubtitle.textContent = `Semana ${isoWeek} · ID: ${dateKey}`;

    // Cargar estado de festivo/cierre
    const currentEvent = EventManager.getDayEvent(dateKey);
    if (currentEvent) {
      dom.dayStatusRadios.forEach(radio => {
        radio.checked = (radio.value === currentEvent.type);
      });
      dom.modalHolidayName.value = currentEvent.title || '';
      dom.holidayNameGroup.style.display = 'block';
    } else {
      dom.dayStatusRadios.forEach(radio => {
        radio.checked = (radio.value === 'workday');
      });
      dom.modalHolidayName.value = '';
      dom.holidayNameGroup.style.display = 'none';
    }

    // Cargar notas
    dom.modalDayNote.value = EventManager.getDayNote(dateKey);

    // Cargar bandas de color personalizadas de este día
    if (dom.modalBandText) dom.modalBandText.value = '';
    renderModalBandsList(dateKey);

    // Renderizar miembros para vacaciones de este día
    const currentVacationMembers = EventManager.getDayVacations(dateKey).map(m => m.id);
    let membersHtml = '';
    
    EventManager.getMembers().forEach(m => {
      const isChecked = currentVacationMembers.includes(m.id);
      membersHtml += `
        <label class="member-check-item">
          <input type="checkbox" value="${m.id}" ${isChecked ? 'checked' : ''}>
          <span class="member-color-dot" style="background-color: ${m.color};"></span>
          <span>${m.name}</span>
        </label>
      `;
    });

    if (EventManager.getMembers().length === 0) {
      membersHtml = '<p style="color:#94a3b8; font-size:0.8rem; grid-column:span 2;">No hay miembros creados. Añade miembros en la pestaña "Equipo".</p>';
    }

    dom.modalMembersVacationList.innerHTML = membersHtml;
    dom.dayModal.classList.add('active');
  }

  function closeDayModal() {
    dom.dayModal.classList.remove('active');
    state.selectedDayKey = null;
  }

  /**
   * Guarda los cambios del modal para el día seleccionado
   */
  function saveDayModal() {
    if (!state.selectedDayKey) return;
    const dateKey = state.selectedDayKey;

    // 1. Guardar estado (Laboral, Festivo, Cierre)
    let selectedStatus = 'workday';
    dom.dayStatusRadios.forEach(r => {
      if (r.checked) selectedStatus = r.value;
    });

    if (selectedStatus === 'workday') {
      EventManager.removeEvent(dateKey);
    } else {
      let title = dom.modalHolidayName.value.trim();
      if (!title && (selectedStatus === 'custom1' || selectedStatus === 'custom2')) {
        const customCfg = state.customDayTypes && state.customDayTypes[selectedStatus];
        title = (customCfg && customCfg.title) ? customCfg.title.trim() : '';
      }
      EventManager.setDayEvent(dateKey, selectedStatus, title);
    }

    // 2. Guardar Vacaciones
    const checkedMemberIds = [];
    const checkboxes = dom.modalMembersVacationList.querySelectorAll('input[type="checkbox"]');
    checkboxes.forEach(cb => {
      if (cb.checked) checkedMemberIds.push(cb.value);
    });
    EventManager.setDayVacations(dateKey, checkedMemberIds);

    // 3. Guardar Nota
    const note = dom.modalDayNote.value.trim();
    EventManager.setDayNote(dateKey, note);

    // 4. Si el usuario escribió texto en la banda pero no pulsó "+ Añadir", añadirla automáticamente al guardar
    if (dom.modalBandText && dom.modalBandText.value.trim()) {
      const bColor = dom.modalBandColor ? dom.modalBandColor.value : '#0ea5e9';
      EventManager.addDayBand(dateKey, dom.modalBandText.value.trim(), bColor);
      dom.modalBandText.value = '';
    }

    closeDayModal();
    updateCalendar();
    renderMembersList();
    renderEventsList();
    renderBandsList();
    showToast(`Día ${dateKey} actualizado`);
  }

  /**
   * Renderiza la lista de miembros en la pestaña de Equipo
   * Permite modificar el color en vivo y editar nombres
   */
  function renderMembersList() {
    const members = EventManager.getMembers();
    let html = '';

    members.forEach(m => {
      const daysCount = EventManager.getMemberVacationDays(m.id).length;
      html += `
        <div class="member-item" data-id="${m.id}">
          <div class="member-info">
            <input type="color" class="member-color-inline" value="${m.color}" data-id="${m.id}" title="Cambiar color de vacaciones">
            <strong class="member-name-text" data-id="${m.id}" title="Clic para renombrar">${m.name}</strong>
            <span class="member-days-badge">${daysCount} ${daysCount === 1 ? 'día' : 'días'}</span>
          </div>
          <button class="item-delete-btn" data-id="${m.id}" title="Eliminar miembro">&times;</button>
        </div>
      `;
    });

    dom.membersList.innerHTML = html || '<p style="color:#94a3b8; font-size:0.78rem;">No hay miembros registrados.</p>';

    // Actualizar select de asignación de vacaciones
    let selectHtml = '';
    members.forEach(m => {
      selectHtml += `<option value="${m.id}">${m.name}</option>`;
    });
    dom.vacationMemberSelect.innerHTML = selectHtml;

    // Vincular selectores de color inline
    dom.membersList.querySelectorAll('.member-color-inline').forEach(input => {
      input.addEventListener('input', (e) => {
        const id = e.target.getAttribute('data-id');
        const newColor = e.target.value;
        EventManager.updateMemberColor(id, newColor);
        updateCalendar();
        renderVacationsSummaryList();
      });
    });

    // Vincular clic para renombrar miembro
    dom.membersList.querySelectorAll('.member-name-text').forEach(el => {
      el.addEventListener('click', (e) => {
        const id = e.target.getAttribute('data-id');
        const currentName = e.target.textContent;
        const newName = prompt('Modificar nombre del miembro:', currentName);
        if (newName && newName.trim() && newName.trim() !== currentName) {
          EventManager.updateMemberName(id, newName.trim());
          renderMembersList();
          updateCalendar();
          showToast('Nombre actualizado');
        }
      });
    });

    // Vincular botones eliminar
    dom.membersList.querySelectorAll('.item-delete-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const id = e.target.getAttribute('data-id');
        if (confirm('¿Eliminar a este miembro y todas sus vacaciones asignadas?')) {
          EventManager.removeMember(id);
          renderMembersList();
          updateCalendar();
          showToast('Miembro eliminado');
        }
      });
    });

    // Actualizar resumen de vacaciones asignadas
    renderVacationsSummaryList();
  }

  /**
   * Renderiza el resumen de días de vacaciones asignados por miembro
   * y permite eliminar días sueltos con un solo clic.
   */
  function renderVacationsSummaryList() {
    const members = EventManager.getMembers();
    let html = '';

    members.forEach(m => {
      const dates = EventManager.getMemberVacationDays(m.id);
      if (dates.length > 0) {
        html += `
          <div class="member-vacation-card">
            <div class="member-vacation-header">
              <div class="d-flex align-center gap-2">
                <span class="member-color-dot" style="background-color: ${m.color};"></span>
                <strong>${m.name}</strong>
                <span class="member-days-badge">${dates.length} días</span>
              </div>
              <button class="btn-link-danger btn-clear-member-vac" data-id="${m.id}">Borrar todas</button>
            </div>
            <div class="vacation-tags-wrap">
        `;
        dates.forEach(d => {
          html += `
            <span class="vacation-date-chip">
              ${d}
              <span class="chip-del-btn" data-member="${m.id}" data-date="${d}" title="Quitar este día">&times;</span>
            </span>
          `;
        });
        html += `
            </div>
          </div>
        `;
      }
    });

    dom.vacationsSummaryList.innerHTML = html || '<p style="color:#94a3b8; font-size:0.75rem;">No hay vacaciones asignadas aún.</p>';

    // Vincular eliminación de días sueltos
    dom.vacationsSummaryList.querySelectorAll('.chip-del-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const memberId = e.target.getAttribute('data-member');
        const dateKey = e.target.getAttribute('data-date');
        EventManager.removeDayVacation(memberId, dateKey);
        renderMembersList();
        updateCalendar();
        showToast(`Día ${dateKey} eliminado`);
      });
    });

    // Vincular botón borrar todas de un miembro
    dom.vacationsSummaryList.querySelectorAll('.btn-clear-member-vac').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const memberId = e.target.getAttribute('data-id');
        if (confirm('¿Eliminar todas las vacaciones de este miembro?')) {
          EventManager.clearMemberVacations(memberId);
          renderMembersList();
          updateCalendar();
          showToast('Vacaciones eliminadas');
        }
      });
    });
  }

  /**
   * Renderiza la lista de festivos y cierres registrados
   */
  function renderEventsList() {
    const events = EventManager.state.events;
    const sortedKeys = Object.keys(events).sort();
    let html = '';

    sortedKeys.forEach(dateKey => {
      const ev = events[dateKey];
      let iconHtml = '🚩';
      if (ev.type === 'holiday') {
        iconHtml = '🎉';
      } else if (ev.type === 'closure') {
        iconHtml = '🏢';
      } else if (ev.type === 'custom1' || ev.type === 'custom2') {
        const customCfg = state.customDayTypes && state.customDayTypes[ev.type];
        const dotColor = (customCfg && customCfg.color) ? customCfg.color : '#2563eb';
        iconHtml = `<span class="member-color-dot" style="background-color: ${dotColor}; display:inline-block; vertical-align:middle;"></span>`;
      }
      html += `
        <div class="event-item">
          <div class="event-info">
            <span>${iconHtml}</span>
            <span><code>${dateKey}</code> · <strong>${ev.title}</strong></span>
          </div>
          <button class="item-delete-btn" data-date="${dateKey}" title="Eliminar">&times;</button>
        </div>
      `;
    });

    dom.eventsList.innerHTML = html || '<p style="color:#94a3b8; font-size:0.78rem;">No hay festivos ni cierres asignados.</p>';
    dom.eventCountBadge.textContent = sortedKeys.length;

    // Vincular botones eliminar evento
    dom.eventsList.querySelectorAll('.item-delete-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const dateKey = e.target.getAttribute('data-date');
        EventManager.removeEvent(dateKey);
        renderEventsList();
        updateCalendar();
      });
    });
  }

  /**
   * Renderiza las bandas de color personalizadas en el modal de un día concreto
   */
  function renderModalBandsList(dateKey) {
    if (!dom.modalBandsList) return;
    const bands = EventManager.getDayBands(dateKey);
    let html = '';

    bands.forEach(b => {
      const fg = getContrastColor(b.color);
      html += `
        <div class="modal-band-item">
          <span class="modal-band-preview" style="background-color: ${b.color}; color: ${fg};">${b.text}</span>
          <button type="button" class="item-delete-btn" data-band-id="${b.id}" title="Eliminar banda">&times;</button>
        </div>
      `;
    });

    dom.modalBandsList.innerHTML = html;

    dom.modalBandsList.querySelectorAll('.item-delete-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const bandId = e.target.getAttribute('data-band-id');
        EventManager.removeDayBand(dateKey, bandId);
        renderModalBandsList(dateKey);
        renderBandsList();
        updateCalendar();
      });
    });
  }

  /**
   * Renderiza la lista de bandas de color personalizadas en el dashboard
   */
  function renderBandsList() {
    if (!dom.bandsList) return;
    const allBands = EventManager.state.bands || {};
    const sortedDates = Object.keys(allBands).sort();
    let html = '';

    sortedDates.forEach(dateKey => {
      const dayBands = allBands[dateKey] || [];
      dayBands.forEach(b => {
        const fg = getContrastColor(b.color);
        html += `
          <div class="event-item">
            <div class="event-info">
              <span class="modal-band-preview" style="background-color: ${b.color}; color: ${fg}; font-size:0.7rem; padding:1px 6px;">${b.text}</span>
              <code>${dateKey}</code>
            </div>
            <button type="button" class="item-delete-btn" data-date="${dateKey}" data-band-id="${b.id}" title="Eliminar banda">&times;</button>
          </div>
        `;
      });
    });

    dom.bandsList.innerHTML = html || '<p style="color:#94a3b8; font-size:0.75rem;">No hay bandas añadidas.</p>';

    dom.bandsList.querySelectorAll('.item-delete-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const dateKey = e.target.getAttribute('data-date');
        const bandId = e.target.getAttribute('data-band-id');
        EventManager.removeDayBand(dateKey, bandId);
        renderBandsList();
        updateCalendar();
      });
    });
  }

  /* ==========================================================================
     WORKSPACE & MULTI-CALENDAR FUNCTIONS
     ========================================================================== */

  /**
   * Carga la configuración del objeto de calendario activo en el estado y en los inputs del DOM
   */
  function loadActiveCalendarIntoState(activeCal) {
    if (!activeCal) return;
    const cfg = activeCal.config || {};
    state.startDate = cfg.startDate || '2026-09-01';
    state.endDate = cfg.endDate || '2027-08-31';
    state.weeksPerPage = cfg.weeksPerPage || 6;
    state.pageSize = cfg.pageSize || 'a4-landscape';
    state.showCutGuides = cfg.showCutGuides !== false;
    state.headerFirstPageOnly = cfg.headerFirstPageOnly !== false;
    state.highlightWednesday = cfg.highlightWednesday === true;
    state.showRightMonthSpine = cfg.showRightMonthSpine !== false;
    state.showPageNumbers = cfg.showPageNumbers !== false;
    state.weekendDisplay = cfg.weekendDisplay || 'full';
    state.equalDayWidths = cfg.equalDayWidths === true;
    state.weekNumberWidth = cfg.weekNumberWidth || 'normal';
    state.fontScale = cfg.fontScale || 'normal';
    state.weekStartDay = cfg.weekStartDay !== undefined ? cfg.weekStartDay : 1;
    state.language = cfg.language || 'ca';
    state.theme = cfg.theme || 'theme-senyera';
    state.calendarTitle = cfg.calendarTitle || '';
    state.customLogo = cfg.customLogo || null;
    state.customDayTypes = {
      custom1: {
        title: (cfg.customDayTypes && cfg.customDayTypes.custom1 && cfg.customDayTypes.custom1.title) || '',
        color: (cfg.customDayTypes && cfg.customDayTypes.custom1 && cfg.customDayTypes.custom1.color) || '#2563eb'
      },
      custom2: {
        title: (cfg.customDayTypes && cfg.customDayTypes.custom2 && cfg.customDayTypes.custom2.title) || '',
        color: (cfg.customDayTypes && cfg.customDayTypes.custom2 && cfg.customDayTypes.custom2.color) || '#7c3aed'
      }
    };
    state.viewMode = (cfg.viewMode === 'pages') ? 'pages' : 'continuous';
    state.zoomLevel = (typeof cfg.zoomLevel === 'number' && !isNaN(cfg.zoomLevel) && cfg.zoomLevel >= 0.3) ? cfg.zoomLevel : 1.0;

    // Sincronizar inputs del DOM
    if (dom.startDate) dom.startDate.value = state.startDate;
    if (dom.endDate) dom.endDate.value = state.endDate;
    if (dom.weeksPerPage) dom.weeksPerPage.value = state.weeksPerPage;
    if (dom.pageSize) dom.pageSize.value = state.pageSize;
    if (dom.fontScale) dom.fontScale.value = state.fontScale;
    if (dom.equalDayWidths) dom.equalDayWidths.checked = state.equalDayWidths;
    if (dom.weekNumberWidth) dom.weekNumberWidth.value = state.weekNumberWidth;
    if (dom.showCutGuides) dom.showCutGuides.checked = state.showCutGuides;
    if (dom.headerFirstPageOnly) dom.headerFirstPageOnly.checked = state.headerFirstPageOnly;
    if (dom.highlightWednesday) dom.highlightWednesday.checked = state.highlightWednesday;
    if (dom.showRightMonthSpine) dom.showRightMonthSpine.checked = state.showRightMonthSpine;
    if (dom.showPageNumbers) dom.showPageNumbers.checked = state.showPageNumbers;
    if (dom.weekendDisplay) dom.weekendDisplay.value = state.weekendDisplay;
    if (dom.weekStartDay) dom.weekStartDay.value = state.weekStartDay;
    if (dom.calendarLanguage) dom.calendarLanguage.value = state.language;
    if (dom.calendarTitle) dom.calendarTitle.value = state.calendarTitle;

    syncCustomDayTypesUI();

    // Sincronizar botones de vista
    if (dom.viewContinuousBtn && dom.viewPagesBtn) {
      dom.viewContinuousBtn.classList.toggle('active', state.viewMode === 'continuous');
      dom.viewPagesBtn.classList.toggle('active', state.viewMode === 'pages');
    }

    // Sincronizar texto de zoom
    if (dom.zoomLevelText) {
      dom.zoomLevelText.textContent = `${Math.round(state.zoomLevel * 100)}%`;
    }

    // Sincronizar tema activo en picker
    if (dom.themeOptions) {
      dom.themeOptions.forEach(opt => {
        opt.classList.toggle('active', opt.getAttribute('data-theme') === state.theme);
      });
    }

    // Sincronizar previsualización de logo
    updateLogoPreview();

    // Sincronizar etiqueta de proyecto en el header
    if (dom.headerActiveCalName) {
      dom.headerActiveCalName.textContent = activeCal.name || 'Calendari Principal';
    }
    document.title = `${activeCal.name || 'Calendari'} · WallPlan`;

    // Sincronizar selector desplegable del header
    syncHeaderWorkspaceSelect();
  }

  /**
   * Sincronitza el selector desplegable directe de la barra superior
   */
  function syncHeaderWorkspaceSelect() {
    if (!dom.headerWorkspaceSelect) return;
    const list = WorkspaceManager.getCalendarsList();
    const activeId = WorkspaceManager.getActiveId();
    let optionsHtml = '';
    list.forEach(cal => {
      const isSelected = (cal.id === activeId);
      optionsHtml += `<option value="${cal.id}" ${isSelected ? 'selected' : ''}>${cal.name}</option>`;
    });
    dom.headerWorkspaceSelect.innerHTML = optionsHtml;
    dom.headerWorkspaceSelect.value = activeId;
    if (dom.headerActiveCalName) {
      const activeCal = WorkspaceManager.getActiveCalendar();
      dom.headerActiveCalName.textContent = activeCal ? activeCal.name : 'Calendari Principal';
    }
  }

  /**
   * Renderiza la cuadrícula de tarjetas de proyectos en el modal de Workspace
   */
  function renderWorkspaceCards() {
    const list = WorkspaceManager.getCalendarsList();
    const activeId = WorkspaceManager.getActiveId();
    let html = '';

    list.forEach(cal => {
      const isActive = (cal.id === activeId);
      const memCount = (cal.data && cal.data.members) ? cal.data.members.length : 0;
      const evCount = (cal.data && cal.data.events) ? Object.keys(cal.data.events).length : 0;
      const startD = (cal.config && cal.config.startDate) ? cal.config.startDate : '2026-09-01';
      const endD = (cal.config && cal.config.endDate) ? cal.config.endDate : '2027-08-31';
      const themeRaw = (cal.config && cal.config.theme) ? cal.config.theme.replace('theme-', '') : 'senyera';
      const themeNice = themeRaw === 'eco-white' ? '🌱 Estalvi Tinta' : themeRaw.charAt(0).toUpperCase() + themeRaw.slice(1);

      html += `
        <div class="workspace-card ${isActive ? 'is-active' : ''}" data-id="${cal.id}" title="${isActive ? 'Calendari actualment actiu' : 'Fes clic per obrir ' + cal.name}">
          <div class="workspace-card-header">
            <div class="workspace-card-title-group">
              <h4 class="workspace-card-name" title="${cal.name}">${cal.name}</h4>
              ${isActive ? '<span class="badge-active-pill">Actiu</span>' : ''}
            </div>
            <span class="theme-tag">${themeNice}</span>
          </div>

          <div class="workspace-card-body">
            <div class="workspace-card-detail">
              <span class="detail-label">📅 Període:</span>
              <span class="detail-val"><code>${startD}</code> a <code>${endD}</code></span>
            </div>
            <div class="workspace-card-detail">
              <span class="detail-label">👥 Contingut:</span>
              <span class="detail-val">${memCount} membres · ${evCount} festius/tancaments</span>
            </div>
          </div>

          <div class="workspace-card-actions">
            ${isActive 
              ? `<button class="btn btn-sm btn-primary-soft" disabled>✓ Obert</button>`
              : `<button class="btn btn-sm btn-primary btn-switch-cal" data-id="${cal.id}">Obrir / Entrar</button>`
            }
            <button class="btn btn-sm btn-secondary btn-clone-cal" data-id="${cal.id}" title="Duplicar aquest calendari">Duplicar</button>
            <button class="btn btn-sm btn-secondary btn-rename-cal" data-id="${cal.id}" title="Reanomenar projecte">Reanomenar</button>
            <button class="btn btn-sm btn-danger-outline btn-delete-cal" data-id="${cal.id}" title="Eliminar projecte" ${list.length <= 1 ? 'disabled style="opacity:0.4;"' : ''}>Eliminar</button>
          </div>
        </div>
      `;
    });

    dom.workspaceCalendarGrid.innerHTML = html;

    // Vincular clics a tota la targeta (transició ràpida en fer clic a qualsevol part del requadre)
    dom.workspaceCalendarGrid.querySelectorAll('.workspace-card').forEach(card => {
      card.addEventListener('click', (e) => {
        // Ignorar si s'ha fet clic en accions secundàries (duplicar, reanomenar, eliminar)
        if (e.target.closest('.btn-clone-cal, .btn-rename-cal, .btn-delete-cal')) {
          return;
        }
        const id = card.getAttribute('data-id');
        if (id && id !== WorkspaceManager.getActiveId()) {
          switchActiveCalendar(id);
          closeWorkspaceModal();
        }
      });
    });

    // Vincular botó explícit Obrir / Entrar
    dom.workspaceCalendarGrid.querySelectorAll('.btn-switch-cal').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const id = btn.getAttribute('data-id');
        if (id && id !== WorkspaceManager.getActiveId()) {
          switchActiveCalendar(id);
          closeWorkspaceModal();
        }
      });
    });

    dom.workspaceCalendarGrid.querySelectorAll('.btn-clone-cal').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const id = btn.getAttribute('data-id');
        const duplicated = WorkspaceManager.duplicateCalendar(id);
        if (duplicated) {
          syncHeaderWorkspaceSelect();
          renderWorkspaceCards();
          showToast(`Calendari duplicat com a "${duplicated.name}"`);
        }
      });
    });

    dom.workspaceCalendarGrid.querySelectorAll('.btn-rename-cal').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const id = btn.getAttribute('data-id');
        openCalendarFormModal('rename', id);
      });
    });

    dom.workspaceCalendarGrid.querySelectorAll('.btn-delete-cal').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const id = btn.getAttribute('data-id');
        const calObj = WorkspaceManager.workspace.calendars[id];
        const name = calObj ? calObj.name : 'aquest calendari';
        if (confirm(`Estàs segur que vols eliminar definitivament el calendari "${name}"?`)) {
          const wasActive = (WorkspaceManager.getActiveId() === id);
          if (WorkspaceManager.deleteCalendar(id)) {
            if (wasActive) {
              switchActiveCalendar(WorkspaceManager.getActiveId());
            }
            syncHeaderWorkspaceSelect();
            renderWorkspaceCards();
            showToast(`Calendari "${name}" eliminat`);
          }
        }
      });
    });
  }

  /**
   * Canvia el calendari actiu i actualitza tota l'aplicació amb transició fluida
   */
  function switchActiveCalendar(id) {
    if (!id) return;

    // Assegurar que la configuració de l'estat actual queda guardada al calendari actiu sortint
    if (typeof WorkspaceManager !== 'undefined' && WorkspaceManager.updateActiveConfig) {
      WorkspaceManager.updateActiveConfig(state);
    }

    if (WorkspaceManager.setActive(id)) {
      const active = WorkspaceManager.getActiveCalendar();
      EventManager.loadFromActiveCalendar(active);
      loadActiveCalendarIntoState(active);
      syncHeaderWorkspaceSelect();
      renderMembersList();
      renderEventsList();
      renderBandsList();
      updateCalendar();

      // Transició suau de re-renderitzat visual
      if (dom.calendarRoot) {
        dom.calendarRoot.style.opacity = '0.35';
        dom.calendarRoot.style.transition = 'opacity 0.22s ease';
        setTimeout(() => {
          dom.calendarRoot.style.opacity = '1';
        }, 40);
      }

      showToast(`Has entrat a "${active.name}"`);
    }
  }

  /**
   * Obre el modal del gestor de projectes
   */
  function openWorkspaceModal() {
    renderWorkspaceCards();
    dom.workspaceModal.classList.add('active', 'open');
  }

  /**
   * Tanca el modal del gestor de projectes
   */
  function closeWorkspaceModal() {
    dom.workspaceModal.classList.remove('active', 'open');
  }

  /**
   * Obre el modal per crear o reanomenar un calendari
   */
  function openCalendarFormModal(mode = 'create', targetId = null) {
    formModalMode = mode;
    formModalTargetId = targetId;

    if (mode === 'create') {
      dom.calendarFormIcon.textContent = '➕';
      dom.calendarFormTitle.textContent = 'Crear Nou Calendari';
      dom.calendarFormSubtitle.textContent = 'Introdueix un nom per al teu nou projecte';
      dom.calendarFormNameInput.value = '';
      dom.calendarFormTemplateGroup.style.display = 'block';
      // Restablir template per defecte
      document.querySelectorAll('#calendarFormModal .toggle-card').forEach((c, idx) => {
        c.classList.toggle('active', idx === 0);
        const r = c.querySelector('input[type="radio"]');
        if (r) r.checked = (idx === 0);
      });
    } else {
      dom.calendarFormIcon.textContent = '✏️';
      dom.calendarFormTitle.textContent = 'Reanomenar Calendari';
      dom.calendarFormSubtitle.textContent = 'Modifica el nom del projecte';
      const cal = WorkspaceManager.workspace.calendars[targetId];
      dom.calendarFormNameInput.value = cal ? cal.name : '';
      dom.calendarFormTemplateGroup.style.display = 'none';
    }

    dom.calendarFormModal.classList.add('active', 'open');
    setTimeout(() => {
      dom.calendarFormNameInput.focus();
      dom.calendarFormNameInput.select();
    }, 100);
  }

  /**
   * Tanca el modal de formulari de calendari
   */
  function closeCalendarFormModal() {
    dom.calendarFormModal.classList.remove('active', 'open');
  }

  /**
   * Desa el formulari de creació o reanomenat de calendari
   */
  function saveCalendarForm() {
    const name = dom.calendarFormNameInput.value.trim();
    if (!name) {
      alert('Si us plau, introdueix un nom per al calendari.');
      return;
    }

    if (formModalMode === 'create') {
      const templateVal = document.querySelector('input[name="calendarTemplateRadio"]:checked')?.value || 'current';
      const cloneFromId = (templateVal === 'current') ? WorkspaceManager.getActiveId() : null;
      const newCal = WorkspaceManager.createCalendar(name, cloneFromId);
      if (newCal) {
        switchActiveCalendar(newCal.id);
        closeCalendarFormModal();
        closeWorkspaceModal();
        showToast(`Nou calendari "${newCal.name}" creat correctament!`);
      }
    } else if (formModalMode === 'rename' && formModalTargetId) {
      if (WorkspaceManager.renameCalendar(formModalTargetId, name)) {
        if (WorkspaceManager.getActiveId() === formModalTargetId) {
          if (dom.headerActiveCalName) dom.headerActiveCalName.textContent = name;
          document.title = `${name} · WallPlan`;
        }
        syncHeaderWorkspaceSelect();
        renderWorkspaceCards();
        closeCalendarFormModal();
        showToast(`Nom canviat a "${name}"`);
      }
    }
  }

  /**
   * Configuración de Presets de Rango de Fechas
   */
  function applyPreset(presetType) {
    const now = new Date();
    const currentYear = now.getFullYear();

    switch (presetType) {
      case 'current-year':
        state.startDate = `${currentYear}-01-01`;
        state.endDate = `${currentYear}-12-31`;
        break;
      case 'next-year':
        state.startDate = `${currentYear + 1}-01-01`;
        state.endDate = `${currentYear + 1}-12-31`;
        break;
      case 'academic': // Septiembre a Agosto
        state.startDate = `${currentYear}-09-01`;
        state.endDate = `${currentYear + 1}-08-31`;
        break;
      case 'q1-q2':
        state.startDate = `${currentYear}-01-01`;
        state.endDate = `${currentYear}-06-30`;
        break;
      case 'full-18m':
        state.startDate = `${currentYear}-01-01`;
        state.endDate = `${currentYear + 1}-06-30`;
        break;
    }

    dom.startDate.value = state.startDate;
    dom.endDate.value = state.endDate;

    // Actualizar estado activo en chips
    dom.presetChips.forEach(chip => {
      chip.classList.toggle('active', chip.getAttribute('data-preset') === presetType);
    });

    updateCalendar();
  }

  /* ==========================================================================
     EVENT LISTENERS & BINDINGS
     ========================================================================== */

  // Tabs de la barra lateral
  dom.tabButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const tabName = btn.getAttribute('data-tab');
      dom.tabButtons.forEach(b => b.classList.remove('active'));
      dom.tabPanes.forEach(p => p.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById(`tab-${tabName}`).classList.add('active');
    });
  });

  // Presets de Fechas
  dom.presetChips.forEach(chip => {
    chip.addEventListener('click', () => {
      applyPreset(chip.getAttribute('data-preset'));
    });
  });

  // Inputs de Fechas
  dom.startDate.addEventListener('change', (e) => {
    state.startDate = e.target.value;
    updateCalendar();
  });

  dom.endDate.addEventListener('change', (e) => {
    state.endDate = e.target.value;
    updateCalendar();
  });

  // Opciones de Impresión
  dom.pageSize.addEventListener('change', (e) => {
    state.pageSize = e.target.value;
    updateCalendar();
  });

  dom.weeksPerPage.addEventListener('change', (e) => {
    state.weeksPerPage = parseInt(e.target.value, 10);
    updateCalendar();
  });

  if (dom.fontScale) {
    dom.fontScale.addEventListener('change', (e) => {
      state.fontScale = e.target.value;
      updateCalendar();
    });
  }

  if (dom.equalDayWidths) {
    dom.equalDayWidths.addEventListener('change', (e) => {
      state.equalDayWidths = e.target.checked;
      updateCalendar();
    });
  }

  if (dom.weekNumberWidth) {
    dom.weekNumberWidth.addEventListener('change', (e) => {
      state.weekNumberWidth = e.target.value;
      updateCalendar();
    });
  }

  dom.showCutGuides.addEventListener('change', (e) => {
    state.showCutGuides = e.target.checked;
    updateCalendar();
  });

  if (dom.headerFirstPageOnly) {
    dom.headerFirstPageOnly.addEventListener('change', (e) => {
      state.headerFirstPageOnly = e.target.checked;
      updateCalendar();
    });
  }

  if (dom.highlightWednesday) {
    dom.highlightWednesday.addEventListener('change', (e) => {
      state.highlightWednesday = e.target.checked;
      updateCalendar();
    });
  }

  if (dom.showRightMonthSpine) {
    dom.showRightMonthSpine.addEventListener('change', (e) => {
      state.showRightMonthSpine = e.target.checked;
      updateCalendar();
    });
  }

  dom.showPageNumbers.addEventListener('change', (e) => {
    state.showPageNumbers = e.target.checked;
    updateCalendar();
  });

  dom.weekendDisplay.addEventListener('change', (e) => {
    state.weekendDisplay = e.target.value;
    updateCalendar();
  });

  dom.weekStartDay.addEventListener('change', (e) => {
    state.weekStartDay = parseInt(e.target.value, 10);
    updateCalendar();
  });

  if (dom.calendarLanguage) {
    dom.calendarLanguage.addEventListener('change', (e) => {
      state.language = e.target.value;
      updateCalendar();
    });
  }

  dom.calendarTitle.addEventListener('input', (e) => {
    state.calendarTitle = e.target.value.trim();
    updateCalendar();
  });

  // Logotipo Personalizado
  function updateLogoPreview() {
    if (state.customLogo) {
      dom.logoPreviewImg.src = state.customLogo;
      dom.logoPreviewImg.style.display = 'block';
      dom.logoPreviewPlaceholder.style.display = 'none';
      dom.btnResetLogo.style.display = 'inline-block';
    } else {
      dom.logoPreviewImg.src = '';
      dom.logoPreviewImg.style.display = 'none';
      dom.logoPreviewPlaceholder.style.display = 'inline-block';
      dom.btnResetLogo.style.display = 'none';
    }
  }

  dom.inputCustomLogo.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      state.customLogo = event.target.result;
      try {
        localStorage.setItem('wallplan_custom_logo', state.customLogo);
      } catch (err) {
        console.warn('No se pudo guardar el logo en localStorage (tamaño excedido)', err);
      }
      updateLogoPreview();
      updateCalendar();
      showToast('Logotip actualitzat correctament');
    };
    reader.readAsDataURL(file);
  });

  dom.btnResetLogo.addEventListener('click', () => {
    state.customLogo = null;
    localStorage.removeItem('wallplan_custom_logo');
    dom.inputCustomLogo.value = '';
    updateLogoPreview();
    updateCalendar();
    showToast('Restablert al logotip original de Dynacast');
  });

  // Inicializar preview de logo
  updateLogoPreview();

  // Theme Picker
  dom.themeOptions.forEach(opt => {
    opt.addEventListener('click', () => {
      dom.themeOptions.forEach(o => o.classList.remove('active'));
      opt.classList.add('active');
      state.theme = opt.getAttribute('data-theme');
      updateCalendar();
    });
  });

  // Vista Mural Continuo vs Por Hojas
  dom.viewContinuousBtn.addEventListener('click', () => {
    state.viewMode = 'continuous';
    dom.viewContinuousBtn.classList.add('active');
    dom.viewPagesBtn.classList.remove('active');
    updateCalendar();
  });

  dom.viewPagesBtn.addEventListener('click', () => {
    state.viewMode = 'pages';
    dom.viewPagesBtn.classList.add('active');
    dom.viewContinuousBtn.classList.remove('active');
    updateCalendar();
  });

  // Zoom Controls
  dom.btnZoomIn.addEventListener('click', () => {
    if (state.zoomLevel < 1.6) {
      state.zoomLevel = Math.round((state.zoomLevel + 0.1) * 10) / 10;
      dom.zoomLevelText.textContent = `${Math.round(state.zoomLevel * 100)}%`;
      dom.calendarRoot.style.transform = `scale(${state.zoomLevel})`;
    }
  });

  dom.btnZoomOut.addEventListener('click', () => {
    if (state.zoomLevel > 0.4) {
      state.zoomLevel = Math.round((state.zoomLevel - 0.1) * 10) / 10;
      dom.zoomLevelText.textContent = `${Math.round(state.zoomLevel * 100)}%`;
      dom.calendarRoot.style.transform = `scale(${state.zoomLevel})`;
    }
  });

  dom.btnResetZoom.addEventListener('click', () => {
    state.zoomLevel = 1.0;
    dom.zoomLevelText.textContent = '100%';
    dom.calendarRoot.style.transform = 'scale(1)';
  });

  // Botón Imprimir
  dom.btnPrint.addEventListener('click', () => {
    const prevMode = state.viewMode;
    const prevTransform = dom.calendarRoot.style.transform;
    dom.calendarRoot.style.transform = 'none';
    state.viewMode = 'pages';
    updateCalendar();
    
    setTimeout(() => {
      window.print();
      state.viewMode = prevMode;
      dom.calendarRoot.style.transform = prevTransform;
      if (prevMode === 'continuous') {
        dom.viewContinuousBtn.classList.add('active');
        dom.viewPagesBtn.classList.remove('active');
      }
      updateCalendar();
    }, 200);
  });

  // Soporte universal para impresión (Ctrl + P o menú contextual del navegador)
  window.addEventListener('beforeprint', () => {
    state._prePrintViewMode = state.viewMode;
    state._prePrintTransform = dom.calendarRoot.style.transform;
    dom.calendarRoot.style.transform = 'none';
    state.viewMode = 'pages';
    updateCalendar();
  });

  window.addEventListener('afterprint', () => {
    if (state._prePrintViewMode) {
      state.viewMode = state._prePrintViewMode;
      dom.calendarRoot.style.transform = state._prePrintTransform || 'none';
      if (state.viewMode === 'continuous') {
        dom.viewContinuousBtn.classList.add('active');
        dom.viewPagesBtn.classList.remove('active');
      }
      updateCalendar();
      delete state._prePrintViewMode;
      delete state._prePrintTransform;
    }
  });

  // Exportar & Importar JSON
  dom.btnExportJson.addEventListener('click', () => {
    const exportData = {
      appState: state,
      eventData: EventManager.state
    };
    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `calendario_pared_${state.startDate}_al_${state.endDate}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Archivo JSON exportado con éxito');
  });

  dom.inputImportJson.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target.result);
        if (parsed.eventData) {
          EventManager.importFromJson(JSON.stringify(parsed.eventData));
        } else {
          EventManager.importFromJson(event.target.result);
        }

        if (parsed.appState) {
          Object.assign(state, parsed.appState);
          dom.startDate.value = state.startDate;
          dom.endDate.value = state.endDate;
          dom.pageSize.value = state.pageSize;
          dom.weeksPerPage.value = state.weeksPerPage;
          if (dom.fontScale) dom.fontScale.value = state.fontScale || 'normal';
          if (dom.equalDayWidths) dom.equalDayWidths.checked = state.equalDayWidths === true;
          if (dom.weekNumberWidth) dom.weekNumberWidth.value = state.weekNumberWidth || 'normal';
          dom.showCutGuides.checked = state.showCutGuides;
          if (dom.headerFirstPageOnly) dom.headerFirstPageOnly.checked = state.headerFirstPageOnly;
          if (dom.highlightWednesday) dom.highlightWednesday.checked = state.highlightWednesday;
          if (dom.showRightMonthSpine) dom.showRightMonthSpine.checked = (state.showRightMonthSpine !== false);
          dom.showPageNumbers.checked = state.showPageNumbers;
          dom.calendarTitle.value = state.calendarTitle;
        }

        renderMembersList();
        renderEventsList();
        renderBandsList();
        updateCalendar();
        showToast('Calendario y vacaciones cargados');
      } catch (err) {
        alert('Error al leer el archivo JSON: ' + err.message);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  });

  // Añadir Miembro
  dom.btnAddMember.addEventListener('click', () => {
    const name = dom.newMemberName.value;
    const color = dom.newMemberColor.value;
    if (EventManager.addMember(name, color)) {
      dom.newMemberName.value = '';
      renderMembersList();
      showToast('Miembro añadido al equipo');
    }
  });

  // Alternar modo de asignación de vacaciones (Rango vs Día Suelto)
  dom.vacationModeRadios.forEach(radio => {
    radio.addEventListener('change', (e) => {
      if (e.target.value === 'range') {
        dom.vacationRangeContainer.style.display = 'block';
        dom.vacationSingleContainer.style.display = 'none';
      } else {
        dom.vacationRangeContainer.style.display = 'none';
        dom.vacationSingleContainer.style.display = 'block';
      }
    });
  });

  // Aplicar Vacaciones por Rango
  dom.btnApplyVacationRange.addEventListener('click', () => {
    const memberId = dom.vacationMemberSelect.value;
    const start = dom.vacationStart.value;
    const end = dom.vacationEnd.value;
    const skipWeekends = dom.vacationSkipWeekends.checked;

    if (!memberId || !start || !end) {
      alert('Por favor selecciona un miembro y las fechas de inicio y fin.');
      return;
    }

    EventManager.applyVacationRange(memberId, start, end, skipWeekends);
    renderMembersList();
    updateCalendar();
    showToast('Vacaciones asignadas al período');
  });

  // Aplicar Vacaciones de Día Suelto
  dom.btnApplyVacationSingle.addEventListener('click', () => {
    const memberId = dom.vacationMemberSelect.value;
    const dateKey = dom.vacationSingleDate.value;

    if (!memberId || !dateKey) {
      alert('Selecciona un miembro y la fecha deseada.');
      return;
    }

    if (EventManager.addSingleDayVacation(memberId, dateKey)) {
      renderMembersList();
      updateCalendar();
      showToast(`Día ${dateKey} asignado`);
    } else {
      showToast('Ese día ya estaba asignado a este miembro');
    }
  });

  // Cargar Festivos Predefinidos
  dom.btnLoadPresetHolidays.addEventListener('click', () => {
    const preset = dom.holidayPresetSelect.value;
    const startY = CalendarEngine.parseDateKey(state.startDate).getFullYear();
    const endY = CalendarEngine.parseDateKey(state.endDate).getFullYear();

    EventManager.loadPresetHolidays(preset, startY, endY);
    renderEventsList();
    updateCalendar();
    showToast(`Festivos (${preset}) cargados para ${startY}-${endY}`);
  });

  // Configuración de Tipos de Día Personalizados (custom1 y custom2)
  function bindCustomDayTypeControls(slotKey, titleInput, colorInput, clearBtn) {
    if (titleInput) {
      titleInput.addEventListener('input', (e) => {
        state.customDayTypes[slotKey].title = e.target.value;
        syncCustomDayTypesUI();
        renderEventsList();
        updateCalendar();
      });
    }
    if (colorInput) {
      colorInput.addEventListener('input', (e) => {
        state.customDayTypes[slotKey].color = e.target.value;
        syncCustomDayTypesUI();
        renderEventsList();
        updateCalendar();
      });
    }
    if (clearBtn) {
      clearBtn.addEventListener('click', () => {
        state.customDayTypes[slotKey].title = '';
        syncCustomDayTypesUI();
        renderEventsList();
        updateCalendar();
        showToast('Tipo personalizado desactivado');
      });
    }
  }

  bindCustomDayTypeControls('custom1', dom.customDay1Title, dom.customDay1Color, dom.btnClearCustomDay1);
  bindCustomDayTypeControls('custom2', dom.customDay2Title, dom.customDay2Color, dom.btnClearCustomDay2);

  // Añadir Evento / Festivo Manual
  dom.btnAddEvent.addEventListener('click', () => {
    const date = dom.eventDate.value;
    let title = dom.eventTitle.value.trim();
    const type = dom.eventType.value;

    if (!title && (type === 'custom1' || type === 'custom2')) {
      const customCfg = state.customDayTypes && state.customDayTypes[type];
      title = (customCfg && customCfg.title) ? customCfg.title.trim() : '';
    }

    if (!date || !title) {
      alert('Introduce la fecha y el nombre del festivo/cierre.');
      return;
    }

    EventManager.setDayEvent(date, type, title);
    dom.eventTitle.value = '';
    renderEventsList();
    updateCalendar();
    showToast('Día registrado');
  });

  // Añadir Banda de Color Personalizada desde el Dashboard
  if (dom.btnAddBand) {
    dom.btnAddBand.addEventListener('click', () => {
      const date = dom.bandDate ? dom.bandDate.value : '';
      const text = dom.bandText ? dom.bandText.value.trim() : '';
      const color = dom.bandColor ? dom.bandColor.value : '#0ea5e9';

      if (!date || !text) {
        alert('Introduce la fecha y el texto de la banda.');
        return;
      }

      EventManager.addDayBand(date, text, color);
      if (dom.bandText) dom.bandText.value = '';
      renderBandsList();
      updateCalendar();
      showToast('Banda añadida');
    });
  }

  // Añadir Banda de Color Personalizada desde el Modal de Día
  if (dom.btnModalAddBand) {
    dom.btnModalAddBand.addEventListener('click', () => {
      if (!state.selectedDayKey) return;
      const text = dom.modalBandText ? dom.modalBandText.value.trim() : '';
      const color = dom.modalBandColor ? dom.modalBandColor.value : '#0ea5e9';
      if (!text) {
        alert('Escribe un texto para la banda.');
        return;
      }
      EventManager.addDayBand(state.selectedDayKey, text, color);
      if (dom.modalBandText) dom.modalBandText.value = '';
      renderModalBandsList(state.selectedDayKey);
      renderBandsList();
      updateCalendar();
    });
  }

  // Limpiar todos los eventos
  dom.btnClearAllEvents.addEventListener('click', () => {
    if (confirm('¿Seguro que deseas eliminar todos los festivos y cierres registrados?')) {
      EventManager.clearAllEvents();
      renderEventsList();
      updateCalendar();
      showToast('Festivos y cierres eliminados');
    }
  });

  // Modal Inspector Radio Changes
  dom.dayStatusRadios.forEach(radio => {
    radio.addEventListener('change', (e) => {
      dom.holidayNameGroup.style.display = (e.target.value === 'workday') ? 'none' : 'block';
    });
  });

  // Modal Actions
  dom.btnModalClose.addEventListener('click', closeDayModal);
  dom.btnModalCancel.addEventListener('click', closeDayModal);
  dom.btnModalSave.addEventListener('click', saveDayModal);
  
  dom.btnModalDeleteDayEvents.addEventListener('click', () => {
    if (!state.selectedDayKey) return;
    EventManager.removeEvent(state.selectedDayKey);
    EventManager.setDayVacations(state.selectedDayKey, []);
    EventManager.setDayNote(state.selectedDayKey, '');
    EventManager.clearDayBands(state.selectedDayKey);
    closeDayModal();
    updateCalendar();
    renderMembersList();
    renderEventsList();
    renderBandsList();
    showToast('Anotaciones del día eliminadas');
  });

  /* ==========================================================================
     WORKSPACE & MULTI-CALENDAR EVENT LISTENERS
     ========================================================================== */

  // Desplegable de canvi directe de calendari a la barra superior
  if (dom.headerWorkspaceSelect) {
    dom.headerWorkspaceSelect.addEventListener('change', (e) => {
      const targetId = e.target.value;
      if (targetId && targetId !== WorkspaceManager.getActiveId()) {
        switchActiveCalendar(targetId);
      }
    });
  }

  // Abrir Gestor de Workspace
  if (dom.btnOpenWorkspaceModal) {
    dom.btnOpenWorkspaceModal.addEventListener('click', openWorkspaceModal);
  }
  if (dom.btnCloseWorkspaceModal) {
    dom.btnCloseWorkspaceModal.addEventListener('click', closeWorkspaceModal);
  }
  if (dom.btnDoneWorkspaceModal) {
    dom.btnDoneWorkspaceModal.addEventListener('click', closeWorkspaceModal);
  }

  // Acceso Rápido Crear Calendario en Header y en Modal
  if (dom.btnHeaderNewCal) {
    dom.btnHeaderNewCal.addEventListener('click', () => openCalendarFormModal('create'));
  }
  if (dom.btnCreateNewCalendar) {
    dom.btnCreateNewCalendar.addEventListener('click', () => openCalendarFormModal('create'));
  }

  // Modal Crear / Reanomenar
  if (dom.btnCloseCalendarFormModal) {
    dom.btnCloseCalendarFormModal.addEventListener('click', closeCalendarFormModal);
  }
  if (dom.btnCancelCalendarForm) {
    dom.btnCancelCalendarForm.addEventListener('click', closeCalendarFormModal);
  }
  if (dom.btnSaveCalendarForm) {
    dom.btnSaveCalendarForm.addEventListener('click', saveCalendarForm);
  }
  if (dom.calendarFormNameInput) {
    dom.calendarFormNameInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') saveCalendarForm();
    });
  }

  // Tancar modales en fer clic al fons fosc (backdrop)
  if (dom.workspaceModal) {
    dom.workspaceModal.addEventListener('click', (e) => {
      if (e.target === dom.workspaceModal) closeWorkspaceModal();
    });
  }
  if (dom.calendarFormModal) {
    dom.calendarFormModal.addEventListener('click', (e) => {
      if (e.target === dom.calendarFormModal) closeCalendarFormModal();
    });
  }

  // Interacció de targetes de plantilla al modal de crear
  document.querySelectorAll('#calendarFormModal .toggle-card').forEach(card => {
    card.addEventListener('click', () => {
      document.querySelectorAll('#calendarFormModal .toggle-card').forEach(c => c.classList.remove('active'));
      card.classList.add('active');
      const radio = card.querySelector('input[type="radio"]');
      if (radio) radio.checked = true;
    });
  });

  // Backup i Restauració de Workspace
  if (dom.btnExportWorkspace) {
    dom.btnExportWorkspace.addEventListener('click', () => {
      WorkspaceManager.exportWorkspaceJson();
      showToast('Còpia de seguretat del Workspace descarregada');
    });
  }
  if (dom.inputImportWorkspace) {
    dom.inputImportWorkspace.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = (event) => {
        try {
          const parsed = JSON.parse(event.target.result);
          if (WorkspaceManager.importWorkspaceJson(parsed)) {
            const active = WorkspaceManager.getActiveCalendar();
            EventManager.loadFromActiveCalendar(active);
            loadActiveCalendarIntoState(active);
            renderMembersList();
            renderEventsList();
            renderBandsList();
            updateCalendar();
            renderWorkspaceCards();
            showToast('Workspace restaurat amb èxit!');
          } else {
            alert('El fitxer no té un format de calendari o workspace vàlid.');
          }
        } catch (err) {
          console.error(err);
          alert('Error al llegir el fitxer JSON.');
        }
        dom.inputImportWorkspace.value = '';
      };
      reader.readAsText(file);
    });
  }

  // Inicialització de la vista amb el calendari actiu
  loadActiveCalendarIntoState(initialCalendar);

  const thisYear = new Date().getFullYear();
  document.querySelectorAll('.lbl-current-year').forEach(el => el.textContent = thisYear);
  document.querySelectorAll('.lbl-next-year').forEach(el => el.textContent = thisYear + 1);

  // Fechas iniciales para formularios secundarios
  dom.vacationStart.value = state.startDate;
  dom.vacationEnd.value = state.startDate;
  dom.vacationSingleDate.value = state.startDate;
  dom.eventDate.value = state.startDate;
  if (dom.bandDate) dom.bandDate.value = state.startDate;

  // Render inicial
  renderMembersList();
  renderEventsList();
  renderBandsList();
  updateCalendar();

  // Expondre funcions auxiliars per diagnòstic i automatització
  if (typeof window !== 'undefined') {
    window.WallPlanApp = {
      state,
      switchActiveCalendar,
      syncHeaderWorkspaceSelect,
      openWorkspaceModal,
      closeWorkspaceModal,
      renderWorkspaceCards
    };
  }
  } catch (err) {
    console.error('Error al inicialitzar l\'aplicació:', err);
    var errBox = document.getElementById('debug-error-box');
    if (!errBox) {
      errBox = document.createElement('div');
      errBox.id = 'debug-error-box';
      errBox.style = 'position:fixed;top:0;left:0;right:0;background:#dc2626;color:white;padding:20px;z-index:999999;font-family:monospace;font-size:15px;white-space:pre-wrap;box-shadow:0 10px 30px rgba(0,0,0,0.5);';
      (document.body || document.documentElement).appendChild(errBox);
    }
    errBox.textContent = '❌ ERROR JAVASCRIPT DETECTAT AL CARREGAR:\n' + (err ? err.stack || err.message : err);
  }
});
