/**
 * printManager.js
 * Generador y renderizador de plantillas HTML para vista continua y por páginas.
 * Manejo de marcas de corte, solapas de pegado, visibilidad de larga distancia,
 * números gigantes, fines de semana reducidos y columna lateral derecha de mes continua.
 */

const PrintManager = {
  UI_LABELS: {
    ca: {
      defaultTitle: 'CALENDARI LABORAL',
      weekCol: 'SET',
      weekColShort: 'S',
      monthCol: 'MES',
      monthTitle: 'Mes',
      weekTooltip: 'Setmana de l\'any',
      monthChange: 'Canvi de mes',
      cutGuide: 'TALLAR PER AQUÍ O SOLAPAR AMB EL FULL SEGÜENT',
      continuousWall: 'Mural continu · Dynacast',
      pageLabel: 'Full',
      ofLabel: 'de',
      yearLabel: 'Any',
      newYear: 'Any Nou',
      holiday: 'FESTIU',
      closure: 'TANCAMENT',
      milestone: 'FITA',
      vacation: 'Vacances',
      more: 'més'
    },
    es: {
      defaultTitle: 'CALENDARIO LABORAL',
      weekCol: 'SEM',
      weekColShort: 'S',
      monthCol: 'MES',
      monthTitle: 'Mes',
      weekTooltip: 'Semana del año',
      monthChange: 'Cambio de mes',
      cutGuide: 'CORTAR POR AQUÍ O SOLAPAR CON LA HOJA SIGUIENTE',
      continuousWall: 'Mural continuo · Dynacast',
      pageLabel: 'Hoja',
      ofLabel: 'de',
      yearLabel: 'Año',
      newYear: 'Año Nuevo',
      holiday: 'FESTIVO',
      closure: 'CIERRE',
      milestone: 'HITO',
      vacation: 'Vacaciones',
      more: 'más'
    },
    en: {
      defaultTitle: 'WORK CALENDAR',
      weekCol: 'WK',
      weekColShort: 'W',
      monthCol: 'MONTH',
      monthTitle: 'Month',
      weekTooltip: 'Week',
      monthChange: 'Month change',
      cutGuide: 'CUT HERE OR OVERLAP WITH NEXT PAGE',
      continuousWall: 'Continuous Wall · Dynacast',
      pageLabel: 'Page',
      ofLabel: 'of',
      yearLabel: 'Year',
      newYear: 'New Year',
      holiday: 'HOLIDAY',
      closure: 'CLOSURE',
      milestone: 'MILESTONE',
      vacation: 'Vacation',
      more: 'more'
    }
  },

  getLabels(lang = 'ca') {
    return this.UI_LABELS[lang] || this.UI_LABELS.ca;
  },

  getContrastColor(hexColor) {
    if (!hexColor || typeof hexColor !== 'string' || !hexColor.startsWith('#') || hexColor.length < 7) {
      return '#ffffff';
    }
    const r = parseInt(hexColor.slice(1, 3), 16);
    const g = parseInt(hexColor.slice(3, 5), 16);
    const b = parseInt(hexColor.slice(5, 7), 16);
    const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    return luminance > 0.62 ? '#0f172a' : '#ffffff';
  },

  /**
   * Renderiza el contenido completo del calendario en el contenedor raíz
   */
  render(container, weeks, config) {
    // 1. Asignar previamente las letras y tipos de spine a nivel GLOBAL sobre todo el calendario
    this.assignGlobalMonthSpines(weeks);

    const isPagesView = (config.viewMode === 'pages');
    const weeksPerPage = parseInt(config.weeksPerPage, 10) || 6;
    const pages = CalendarEngine.paginateWeeks(weeks, weeksPerPage);

    container.className = `calendar-container ${isPagesView ? 'pages-view' : 'continuous-view'}`;

    if (isPagesView) {
      this.renderPagesView(container, pages, config);
    } else {
      this.renderContinuousView(container, weeks, config);
    }
  },

  /**
   * Calcula el número total real de semanas puras (100% de ese mes) que tiene un mes en el año natural,
   * y la fecha del lunes donde empieza la primera semana pura.
   */
  getFullMonthPureWeeks(year, monthIndex) {
    const firstDay = new Date(year, monthIndex, 1);
    const dayOfWeek = firstDay.getDay(); // 0 domingo, 1 lunes...
    let firstPureMonday;
    if (dayOfWeek === 1) {
      firstPureMonday = new Date(year, monthIndex, 1);
    } else {
      const diffToMonday = dayOfWeek === 0 ? 1 : (8 - dayOfWeek);
      firstPureMonday = new Date(year, monthIndex, 1 + diffToMonday);
    }

    const lastDayOfMonth = new Date(year, monthIndex + 1, 0);
    const lastDayOfWeek = lastDayOfMonth.getDay();
    let lastPureSunday;
    if (lastDayOfWeek === 0) {
      lastPureSunday = new Date(lastDayOfMonth);
    } else {
      lastPureSunday = new Date(year, monthIndex, lastDayOfMonth.getDate() - lastDayOfWeek);
    }

    const diffMs = lastPureSunday.getTime() - firstPureMonday.getTime();
    if (diffMs < 0) return { totalWeeks: 1, firstPureMonday };
    const diffDays = Math.round(diffMs / 86400000) + 1;
    const totalWeeks = Math.max(1, Math.round(diffDays / 7));
    return { totalWeeks, firstPureMonday };
  },

  /**
   * Asigna cada semana al tipo correspondiente: pura (100% de un mes) o de transición (compartida entre dos meses).
   * Considera la longitud natural del mes completo en el año para que la distribución de letras sea uniforme
   * incluso si el calendario o la página corta el mes a la mitad.
   */
  assignGlobalMonthSpines(allWeeks) {
    // 1. Clasificar cada semana
    allWeeks.forEach((week, idx) => {
      const days = week.days;
      const firstDay = days[0];
      const lastDay = days[days.length - 1];

      // Una semana es de transición si su primer día y su último día pertenecen a meses distintos
      const isTransition = (firstDay.monthIndex !== lastDay.monthIndex);
      if (isTransition) {
        week.spineType = 'transition';
        week.prevMonthIndex = firstDay.monthIndex;
        week.nextMonthIndex = lastDay.monthIndex;
        week.prevMonthName = firstDay.monthName.toUpperCase();
        week.nextMonthName = lastDay.monthName.toUpperCase();
        week.prevIsMonthEven = firstDay.isMonthEven;
        week.nextIsMonthEven = lastDay.isMonthEven;
        week.year = lastDay.year;
        week.monthRunIndex = 0;
        week.monthTotalWeeks = 1;
      } else {
        week.spineType = 'pure';
        week.monthIndex = firstDay.monthIndex;
        week.monthName = firstDay.monthName.toUpperCase();
        week.isMonthEven = firstDay.isMonthEven;
        week.year = firstDay.year;

        const fullInfo = this.getFullMonthPureWeeks(week.year, week.monthIndex);
        const mondayOfThisWeek = week.days[0].date;
        const diffMs = mondayOfThisWeek.getTime() - fullInfo.firstPureMonday.getTime();
        const runIdx = Math.max(0, Math.round(diffMs / (7 * 86400000)));
        week.monthRunIndex = runIdx;
        week.monthTotalWeeks = fullInfo.totalWeeks;
      }

      // Marcas de cambio de mes / año en filas de cuadrícula
      week.isMonthBoundaryRow = (idx > 0 && allWeeks[idx - 1].days[days.length - 1].monthIndex !== lastDay.monthIndex);
      week.isYearBoundaryRow = (idx > 0 && allWeeks[idx - 1].days[days.length - 1].year !== lastDay.year);
    });
  },

  /**
   * Calcula los bloques y rowspans para un conjunto de semanas (una página o vista continua)
   * Los cuadrantes de transición tienen rowspan 1 y diagonal gráfica pura sin texto.
   * Las semanas puras forman el bloque del mes con el texto centrado.
   */
  calculateTableSpines(weeks, prevWeeks = null, nextWeeks = null) {
    const spines = new Array(weeks.length).fill(null);
    let i = 0;

    while (i < weeks.length) {
      const week = weeks[i];
      if (week.spineType === 'transition') {
        spines[i] = {
          type: 'transition',
          rowspan: 1,
          prevMonthIndex: week.prevMonthIndex,
          nextMonthIndex: week.nextMonthIndex,
          prevMonthName: week.prevMonthName,
          nextMonthName: week.nextMonthName,
          prevIsMonthEven: week.prevIsMonthEven,
          nextIsMonthEven: week.nextIsMonthEven,
          year: week.year
        };
        i++;
        continue;
      }

      const monthIdx = week.monthIndex;
      const monthName = week.monthName;
      const chars = monthName.split('');
      const totalK = week.monthTotalWeeks || 1;
      const startOffset = week.monthRunIndex || 0;
      let count = 1;

      while (i + count < weeks.length && weeks[i + count].spineType === 'pure' && weeks[i + count].monthIndex === monthIdx) {
        count++;
      }

      const hasTransitionAbove = (i > 0 && weeks[i - 1].spineType === 'transition');
      const hasTransitionBelow = (i + count < weeks.length && weeks[i + count].spineType === 'transition');
      const hasPureMonthAbove = (i > 0 && weeks[i - 1].spineType === 'pure');
      const hasPureMonthBelow = (i + count < weeks.length && weeks[i + count].spineType === 'pure');

      const isSplitTop = (startOffset > 0);
      const isSplitBottom = (startOffset + count < totalK);

      const trackHeightPercent = (totalK * 100) / count;
      const trackTopPercent = -(startOffset * 100) / count;
      const lettersPerWeek = chars.length / totalK;
      const spineFit = lettersPerWeek <= 2.2 ? 1 : Math.max(0.55, Math.min(1, 2.15 / lettersPerWeek));

      spines[i] = {
        type: 'pure',
        rowspan: count,
        monthName: monthName,
        isMonthEven: week.isMonthEven,
        year: week.year,
        chars: chars,
        totalK: totalK,
        startOffset: startOffset,
        trackHeightPercent: trackHeightPercent,
        trackTopPercent: trackTopPercent,
        spineFit: spineFit.toFixed(3),
        isSplitTop: isSplitTop,
        isSplitBottom: isSplitBottom,
        hasTransitionAbove: hasTransitionAbove,
        hasTransitionBelow: hasTransitionBelow,
        hasPureMonthAbove: hasPureMonthAbove,
        hasPureMonthBelow: hasPureMonthBelow
      };

      i += count;
    }

    return spines;
  },

  /**
   * Renderiza el logotipo oficial de Dynacast o el logo personalizado subido por el usuario
   */
  renderDynacastLogo(config = {}) {
    if (config && config.customLogo) {
      return `
        <div class="dynacast-logo-wrap">
          <img src="${config.customLogo}" alt="Logo" class="dynacast-custom-logo">
        </div>
      `;
    }

    return `
      <div class="dynacast-logo-wrap">
        <svg class="dynacast-logo" viewBox="0 0 250 36" height="30" fill="none" xmlns="http://www.w3.org/2000/svg">
          <!-- Dynacast Precision Mark -->
          <path d="M12 3L22 9V23L12 29L2 23V9L12 3Z" fill="#1e3a8a" stroke="#0f172a" stroke-width="1.8"/>
          <path d="M12 3V29M2 9L22 23M2 23L22 9" stroke="#ffffff" stroke-width="1.2" stroke-linejoin="round"/>
          <circle cx="12" cy="16" r="3.5" fill="#dc2626"/>
          <!-- DYNACAST Wordmark -->
          <text x="32" y="24" font-family="'Montserrat', 'Segoe UI', Arial, sans-serif" font-weight="900" font-size="21" letter-spacing="0.08em" fill="#0f172a">DYNACAST</text>
        </svg>
      </div>
    `;
  },

  /**
   * Renderiza la vista continua (Mural único de pared)
   */
  renderContinuousView(container, weeks, config) {
    const labels = this.getLabels(config.language);
    const spines = this.calculateTableSpines(weeks);
    const title = config.calendarTitle || labels.defaultTitle;

    const gridClasses = ['calendar-grid'];
    if (config.equalDayWidths) gridClasses.push('equal-weekends');
    if (config.weekNumberWidth && config.weekNumberWidth !== 'normal') gridClasses.push('week-col-' + config.weekNumberWidth);
    if (config.showRightMonthSpine === false) gridClasses.push('no-month-spine');

    let html = `
      <div class="calendar-page continuous-page">
        <div class="continuous-main-header">
          <div class="dynacast-header-bar">
            ${this.renderDynacastLogo(config)}
            <div class="dynacast-header-divider"></div>
            <div class="dynacast-header-title">
              <h2>${title}</h2>
            </div>
          </div>
        </div>
        
        <table class="${gridClasses.join(' ')}">
          ${this.renderColGroup(config)}
          ${this.renderTableHeader(config, true)}
          <tbody>
    `;

    weeks.forEach((week, idx) => {
      html += this.renderWeekRow(week, config, spines[idx]);
    });

    html += `
          </tbody>
        </table>
      </div>
    `;

    container.innerHTML = html;
  },

  /**
   * Renderiza la vista paginada (Segmentada en folios listos para imprimir y ensamblar)
   */
  renderPagesView(container, pages, config) {
    const labels = this.getLabels(config.language);
    let html = '';
    const totalPages = pages.length;

    pages.forEach((page, index) => {
      const isFirst = (index === 0);
      const isLast = (index === totalPages - 1);
      const showHeaderThisPage = !config.headerFirstPageOnly || isFirst;
      const prevWeeks = index > 0 ? pages[index - 1].weeks : null;
      const nextWeeks = index < totalPages - 1 ? pages[index + 1].weeks : null;
      const spines = this.calculateTableSpines(page.weeks, prevWeeks, nextWeeks);
      const title = config.calendarTitle || page.headerTitle || labels.defaultTitle;
      const yearsInPage = Array.from(new Set(page.weeks.flatMap(w => w.days.map(d => d.year)))).join('/');

      html += `
        <div class="calendar-page" data-page="${page.pageNumber}" data-weeks-count="${page.weeks.length}">
          <!-- Cabecera de Hoja con Logo Dynacast limpia -->
          <div class="page-top-header">
            <div class="dynacast-header-bar">
              ${this.renderDynacastLogo(config)}
              <div class="dynacast-header-divider"></div>
              <div class="dynacast-header-title">
                <h2>${title}</h2>
              </div>
            </div>
          </div>

          <!-- Cuadrícula Semanal -->
          <table class="calendar-grid ${!showHeaderThisPage ? 'no-header-page' : ''} ${config.equalDayWidths ? 'equal-weekends' : ''} ${config.weekNumberWidth && config.weekNumberWidth !== 'normal' ? 'week-col-' + config.weekNumberWidth : ''} ${config.showRightMonthSpine === false ? 'no-month-spine' : ''}">
            ${this.renderColGroup(config)}
            ${showHeaderThisPage ? this.renderTableHeader(config, false) : ''}
            <tbody>
      `;

      page.weeks.forEach((week, idx) => {
        html += this.renderWeekRow(week, config, spines[idx]);
      });

      html += `
            </tbody>
          </table>

          <!-- Guia de Tall, Solapa de Pegat i Indicador de Full amb Any de Referència -->
          <div class="assembly-overlap-footer ${isLast ? 'last-page-footer' : ''}">
            <div class="cut-line-indicator">
              ${!isLast && config.showCutGuides !== false
                ? `<span>✂️ ${labels.cutGuide} (${page.pageNumber + 1})</span>`
                : `<span>${labels.continuousWall}</span>`}
            </div>
            <div class="overlap-info">
              <span>${labels.pageLabel} ${page.pageNumber} ${labels.ofLabel} ${totalPages} · ${labels.yearLabel} ${yearsInPage}</span>
            </div>
          </div>
        </div>
      `;
    });

    container.innerHTML = html;
  },

  /**
   * Colgroup para controlar el ancho diferencial de días laborables vs fin de semana y columna de mes
   */
  renderColGroup(config) {
    const showSpine = (config.showRightMonthSpine !== false);
    const showWeek = (config.weekNumberWidth !== 'hidden');
    if (config.weekendDisplay === 'workdays-only') {
      return `
        <colgroup>
          ${showWeek ? '<col class="col-week">' : ''}
          <col class="col-workday">
          <col class="col-workday">
          <col class="col-workday">
          <col class="col-workday">
          <col class="col-workday">
          ${showSpine ? '<col class="col-month-right">' : ''}
        </colgroup>
      `;
    }

    return `
      <colgroup>
        ${showWeek ? '<col class="col-week">' : ''}
        <col class="col-workday">
        <col class="col-workday">
        <col class="col-workday">
        <col class="col-workday">
        <col class="col-workday">
        <col class="col-weekend">
        <col class="col-weekend">
        ${showSpine ? '<col class="col-month-right">' : ''}
      </colgroup>
    `;
  },

  /**
   * Cabecera de la tabla de días
   */
  renderTableHeader(config, isContinuous = false) {
    const labels = this.getLabels(config.language);
    const locale = CalendarEngine.getLocale(config.language);
    const days = locale.days.map((name, idx) => ({
      name,
      short: locale.daysShort[idx],
      isWknd: idx >= 5
    }));
    
    let thCells = '';
    if (config.weekNumberWidth !== 'hidden') {
      const weekLabel = config.weekNumberWidth === 'extra-reduced' ? labels.weekColShort : labels.weekCol;
      thCells += `<th class="th-week">${weekLabel}</th>`;
    }
    
    const daysToRender = (config.weekendDisplay === 'workdays-only')
      ? days.slice(0, 5)
      : days;

    daysToRender.forEach(d => {
      let thClass = d.isWknd ? 'th-weekend' : 'th-workday';
      thCells += `<th class="${thClass}" title="${d.name}">${d.short}</th>`;
    });

    if (config.showRightMonthSpine !== false) {
      thCells += `<th class="th-month-right" title="${labels.monthTitle}">${labels.monthCol}</th>`;
    }

    return `
      <thead>
        <tr>
          ${thCells}
        </tr>
      </thead>
    `;
  },

  /**
   * Fila individual de una semana
   */
  renderWeekRow(week, config, spineData = null) {
    const labels = this.getLabels(config.language);
    const rowClasses = ['week-row'];
    if (week.isMonthBoundaryRow) rowClasses.push('month-boundary-row');
    if (week.isYearBoundaryRow) rowClasses.push('year-boundary-row');

    let html = `<tr class="${rowClasses.join(' ')}" data-week="${week.isoWeekNum}">`;

    // 1. Columna del Número de Semana (si no está oculta)
    if (config.weekNumberWidth !== 'hidden') {
      html += `
        <td class="td-week-number" title="${labels.weekTooltip} ${week.isoWeekNum}">
          <span class="week-num-val">${String(week.isoWeekNum).padStart(2, '0')}</span>
        </td>
      `;
    }

    // 2. Celdas de los Días
    const daysToRender = config.weekendDisplay === 'workdays-only' 
      ? week.days.slice(0, 5) 
      : week.days;

    daysToRender.forEach(day => {
      html += this.renderDayCell(day, config);
    });

    // 3. Columna lateral derecha de Mes
    if (config.showRightMonthSpine !== false && spineData) {
      if (spineData.type === 'transition') {
        // Cuadrante Diagonal de Transición (Esquina superior izquierda a inferior derecha)
        html += `
          <td class="td-month-spine month-transition" rowspan="1" title="${labels.monthChange}: ${spineData.prevMonthName} ➔ ${spineData.nextMonthName}">
            <div class="month-transition-viewport">
              <svg class="month-diagonal-svg" viewBox="0 0 100 100" preserveAspectRatio="none">
                <!-- Triángulo Superior (Mes Anterior / Saliente) -->
                <polygon points="0,0 100,0 100,100" class="poly-prev ${spineData.prevIsMonthEven ? 'month-even' : 'month-odd'}" />
                <!-- Triángulo Inferior (Mes Nuevo / Entrante) -->
                <polygon points="0,0 0,100 100,100" class="poly-next ${spineData.nextIsMonthEven ? 'month-even' : 'month-odd'}" />
                <!-- Línea divisoria diagonal de rotulador (Top-Left a Bottom-Right) -->
                <line x1="0" y1="0" x2="100" y2="100" class="line-diagonal" />
              </svg>
            </div>
          </td>
        `;
      } else {
        const splitClasses = [];
        if (spineData.isSplitTop) splitClasses.push('split-top');
        if (spineData.isSplitBottom) splitClasses.push('split-bottom');
        if (spineData.hasTransitionAbove) splitClasses.push('no-border-top');
        if (spineData.hasTransitionBelow) splitClasses.push('no-border-bottom');
        if (spineData.hasPureMonthAbove) splitClasses.push('month-boundary-top');
        if (spineData.hasPureMonthBelow) splitClasses.push('month-boundary-bottom');

        const lettersHtml = spineData.chars.map(l => `<span class="spine-letter">${l}</span>`).join('');
        html += `
          <td class="td-month-spine ${spineData.isMonthEven ? 'month-even' : 'month-odd'} ${splitClasses.join(' ')}" rowspan="${spineData.rowspan}" title="${spineData.monthName} ${spineData.year}">
            <div class="month-spine-viewport">
              <div class="month-spine-continuous-track" style="height: ${spineData.trackHeightPercent}%; top: ${spineData.trackTopPercent}%; --spine-fit: ${spineData.spineFit || 1};">
                ${lettersHtml}
              </div>
            </div>
          </td>
        `;
      }
    }

    html += `</tr>`;
    return html;
  },

  /**
   * Renderizado de la casilla individual de un día
   * Optimizado para visibilidad desde lejos con número gigante
   */
  renderDayCell(day, config) {
    const labels = this.getLabels(config.language);
    const event = EventManager.getDayEvent(day.dateKey);
    const vacations = EventManager.getDayVacations(day.dateKey);
    const note = EventManager.getDayNote(day.dateKey);
    const bands = EventManager.getDayBands(day.dateKey);

    const isHoliday = (event && event.type === 'holiday');
    const isClosure = (event && event.type === 'closure');
    const isMilestone = (event && event.type === 'milestone');
    const isCustom1 = (event && event.type === 'custom1');
    const isCustom2 = (event && event.type === 'custom2');
    const customTypes = (config && config.customDayTypes) ? config.customDayTypes : {};
    const customCfg = isCustom1 ? customTypes.custom1 : (isCustom2 ? customTypes.custom2 : null);

    let classes = ['td-day'];
    classes.push(day.isWeekend ? 'td-weekend' : 'td-workday');
    classes.push(day.isMonthEven ? 'month-even' : 'month-odd');
    
    if (day.isFirstOfMonth) classes.push('is-first-of-month');
    if (day.isMonthLeftBoundary || (day.isFirstOfMonth && day.dayOfWeek !== 1)) {
      classes.push('month-boundary-left');
    }
    if (day.isMonthTopBoundary) {
      classes.push('month-boundary-top');
    }
    // Límite de Cambio de Año (5x más grueso con relieve y ribeteado)
    if (day.isYearBoundaryLeft || (day.isFirstOfMonth && day.monthIndex === 0 && day.dayOfWeek !== 1)) {
      classes.push('year-boundary-left');
    }
    if (day.isYearBoundaryTop) {
      classes.push('year-boundary-top');
    }
    if (isHoliday) classes.push('is-holiday');
    if (isClosure) classes.push('is-closure');
    if (isMilestone) classes.push('is-milestone');
    if (isCustom1) classes.push('is-custom-day', 'is-custom1');
    if (isCustom2) classes.push('is-custom-day', 'is-custom2');
    if (!day.isInRange) classes.push('is-out-of-range');

    let html = `<td class="${classes.join(' ')}" data-date="${day.dateKey}">`;
    html += `<div class="day-cell-inner">`;

    // Cabecera de la celda: Distintivo de Año Nuevo, Nombre de Mes (Día 1) o etiqueta de festivo/cierre/custom
    html += `<div class="day-cell-header">`;
    if (day.isYearBoundaryLeft || (day.isFirstOfMonth && day.monthIndex === 0)) {
      html += `
        <span class="new-year-badge" title="${labels.newYear} ${day.year}">
          ★ ${day.year} ★
        </span>
      `;
    } else if (day.isFirstOfMonth) {
      html += `
        <span class="month-start-badge" title="${day.monthName} ${day.year}">
          ${day.monthShort} ${day.year}
        </span>
      `;
    } else if (isHoliday) {
      html += `<span class="event-mini-badge holiday" title="${event.title}">${labels.holiday}</span>`;
    } else if (isClosure) {
      html += `<span class="event-mini-badge closure" title="${event.title}">${labels.closure}</span>`;
    } else if (isMilestone) {
      html += `<span class="event-mini-badge milestone" title="${event.title}">${labels.milestone}</span>`;
    } else if ((isCustom1 || isCustom2) && customCfg && customCfg.title) {
      html += `<span class="event-mini-badge custom-day" title="${event.title}">${customCfg.title.toUpperCase()}</span>`;
    }
    html += `</div>`;

    // NÚMERO GIGANTE DEL DÍA (Ocupa la mayor parte del cuadrante)
    html += `
      <div class="day-number-container">
        <span class="day-number-giant">${day.dayOfMonth}</span>
      </div>
    `;

    // Zona inferior: 2-3 mini filas de vacaciones / notas
    html += `<div class="day-footer-zone">`;

    // Si hay nota manual o nombre de festivo detallado
    if (note) {
      html += `<div class="day-note-mini" title="${note}">${note}</div>`;
    } else if (isHoliday && event.title && !['Festivo', 'Festiu', 'Holiday'].includes(event.title)) {
      html += `<div class="event-title-mini" title="${event.title}">${event.title}</div>`;
    } else if (isClosure && event.title && !['Cierre', 'Tancament', 'Closure'].includes(event.title)) {
      html += `<div class="event-title-mini" title="${event.title}">${event.title}</div>`;
    } else if ((isCustom1 || isCustom2) && event.title && (!customCfg || event.title !== customCfg.title)) {
      html += `<div class="event-title-mini" title="${event.title}">${event.title}</div>`;
    }

    // Bandas personalizables de color (pueden solaparse con días especiales)
    if (bands.length > 0) {
      bands.forEach(band => {
        const fg = this.getContrastColor(band.color);
        html += `<div class="day-custom-band" style="background-color: ${band.color}; color: ${fg};" title="${band.text}">${band.text}</div>`;
      });
    }

    // Globitos compactos de vacaciones de miembros del equipo en una sola fila horizontal
    if (vacations.length > 0) {
      html += `<div class="vacation-bubbles-row">`;
      const maxShow = 5;
      vacations.slice(0, maxShow).forEach(m => {
        html += `
          <div class="vacation-bubble" style="background-color: ${m.color};" title="${labels.vacation}: ${m.name}">
            <span>${m.initials}</span>
          </div>
        `;
      });
      if (vacations.length > maxShow) {
        html += `<div class="vacation-bubble vacation-more-tag" title="+${vacations.length - maxShow} ${labels.more}">+${vacations.length - maxShow}</div>`;
      }
      html += `</div>`;
    }

    html += `</div>`; // .day-footer-zone
    html += `</div>`; // .day-cell-inner
    html += `</td>`;
    return html;
  }
};
