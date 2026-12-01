/**
 * calendarEngine.js
 * Algoritmo de cálculo de semanas continuas, normas ISO 8601,
 * alternancia de meses sin interrupción y segmentación de páginas.
 */

const CalendarEngine = {
  LOCALES: {
    ca: {
      months: [
        'Gener', 'Febrer', 'Març', 'Abril', 'Maig', 'Juny',
        'Juliol', 'Agost', 'Setembre', 'Octubre', 'Novembre', 'Desembre'
      ],
      monthsShort: ['GEN', 'FEB', 'MAR', 'ABR', 'MAI', 'JUN', 'JUL', 'AGO', 'SET', 'OCT', 'NOV', 'DES'],
      days: ['Dilluns', 'Dimarts', 'Dimecres', 'Dijous', 'Divendres', 'Dissabte', 'Diumenge'],
      daysShort: ['DLL', 'DMT', 'DMC', 'DJU', 'DVI', 'DSS', 'DIU']
    },
    es: {
      months: [
        'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
        'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
      ],
      monthsShort: ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC'],
      days: ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'],
      daysShort: ['LUN', 'MAR', 'MIÉ', 'JUE', 'VIE', 'SÁB', 'DOM']
    },
    en: {
      months: [
        'January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December'
      ],
      monthsShort: ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'],
      days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
      daysShort: ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN']
    }
  },

  getLocale(lang = 'ca') {
    return this.LOCALES[lang] || this.LOCALES.ca;
  },

  MONTH_NAMES_CA: [
    'Gener', 'Febrer', 'Març', 'Abril', 'Maig', 'Juny',
    'Juliol', 'Agost', 'Setembre', 'Octubre', 'Novembre', 'Desembre'
  ],
  
  MONTH_SHORT_CA: [
    'GEN', 'FEB', 'MAR', 'ABR', 'MAI', 'JUN',
    'JUL', 'AGO', 'SET', 'OCT', 'NOV', 'DES'
  ],

  DAY_NAMES_CA: ['Dilluns', 'Dimarts', 'Dimecres', 'Dijous', 'Divendres', 'Dissabte', 'Diumenge'],
  DAY_SHORT_CA: ['DLL', 'DMT', 'DMC', 'DJU', 'DVI', 'DSS', 'DIU'],

  // Alias retrocompatibles
  get MONTH_NAMES_ES() { return this.MONTH_NAMES_CA; },
  get MONTH_SHORT_ES() { return this.MONTH_SHORT_CA; },
  get DAY_NAMES_ES() { return this.DAY_NAMES_CA; },
  get DAY_SHORT_ES() { return this.DAY_SHORT_CA; },

  /**
   * Obtiene el número de semana ISO 8601 de una fecha.
   */
  getISOWeekNumber(date) {
    const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
    const dayNum = d.getUTCDay() || 7;
    d.setUTCDate(d.getUTCDate() + 4 - dayNum);
    const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
    return Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
  },

  /**
   * Formatea una fecha en YYYY-MM-DD local
   */
  formatDateKey(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  },

  /**
   * Parsea un string YYYY-MM-DD en Date a mediodía local (seguro ante DST)
   */
  parseDateKey(dateStr) {
    if (!dateStr || typeof dateStr !== 'string') {
      return new Date(2026, 8, 1, 12, 0, 0);
    }
    const parts = dateStr.split('-');
    if (parts.length !== 3) {
      return new Date(2026, 8, 1, 12, 0, 0);
    }
    const [y, m, d] = parts.map(Number);
    if (isNaN(y) || isNaN(m) || isNaN(d)) {
      return new Date(2026, 8, 1, 12, 0, 0);
    }
    return new Date(y, m - 1, d, 12, 0, 0);
  },

  /**
   * Genera el flujo continuo de semanas entre startDate y endDate
   * Sin romper semanas a mitad de mes.
   */
  generateContinuousWeeks(startDateStr, endDateStr, options = {}) {
    let start = this.parseDateKey(startDateStr);
    let end = this.parseDateKey(endDateStr);
    
    if (isNaN(start.getTime())) start = new Date(2026, 8, 1, 12, 0, 0);
    if (isNaN(end.getTime()) || end < start) {
      end = new Date(start);
      end.setFullYear(end.getFullYear() + 1);
    }

    const weekStartDay = options.weekStartDay !== undefined ? options.weekStartDay : 1; // 1 = Lunes
    const weekendDisplay = options.weekendDisplay || 'full'; // 'full', 'compact', 'workdays-only'
    const locale = this.getLocale(options.language);

    // Ajustar start al primer día de la semana que contiene start
    const current = new Date(start);
    let dayOfWeek = current.getDay(); // 0 = Domingo, 1 = Lunes...
    
    // Normalizar a Lunes = 0 si weekStartDay = 1
    let diff = weekStartDay === 1 
      ? (dayOfWeek === 0 ? -6 : 1 - dayOfWeek)
      : -dayOfWeek;

    current.setDate(current.getDate() + diff);

    const weeks = [];
    let weekIndex = 0;

    // Iterar semanas hasta que hayamos cubierto la fecha de fin (con límite de seguridad a 160 semanas)
    while ((current <= end || weeks.length === 0 || current.getDay() !== (weekStartDay === 1 ? 1 : 0)) && weeks.length < 160) {
      const weekDays = [];
      const monthsInWeekSet = new Set();
      const isoWeekNum = this.getISOWeekNumber(current);

      for (let i = 0; i < 7; i++) {
        const dateObj = new Date(current);
        const dateKey = this.formatDateKey(dateObj);
        const dayOfMonth = dateObj.getDate();
        const monthIndex = dateObj.getMonth();
        const year = dateObj.getFullYear();
        const dayOfWeekIndex = dateObj.getDay(); // 0 domingo, 6 sabado
        const isWeekend = (dayOfWeekIndex === 0 || dayOfWeekIndex === 6);
        const isWednesday = (dayOfWeekIndex === 3);
        const isFirstOfMonth = (dayOfMonth === 1);

        monthsInWeekSet.add(monthIndex);

        // Determinamos si el mes es par o impar para el estilo continuo
        // Usamos (year * 12 + monthIndex) % 2 para alternancia consistente interanual
        const isMonthEven = ((year * 12 + monthIndex) % 2 === 0);

        weekDays.push({
          date: dateObj,
          dateKey: dateKey,
          dayOfMonth: dayOfMonth,
          monthIndex: monthIndex,
          monthName: locale.months[monthIndex],
          monthShort: locale.monthsShort[monthIndex],
          year: year,
          dayOfWeek: dayOfWeekIndex,
          isWeekend: isWeekend,
          isWednesday: isWednesday,
          isFirstOfMonth: isFirstOfMonth,
          isMonthEven: isMonthEven,
          isInRange: (dateObj >= start && dateObj <= end)
        });

        current.setDate(current.getDate() + 1);
      }

      // Nombres de los meses que toca esta semana
      const monthsArray = Array.from(monthsInWeekSet).map(m => locale.monthsShort[m]);
      const monthsLabel = monthsArray.join(' / ');

      weeks.push({
        weekIndex: weekIndex++,
        isoWeekNum: isoWeekNum,
        monthsLabel: monthsLabel,
        days: weekDays
      });

      // Si ya pasamos la fecha final y completamos la última semana, terminamos
      if (current > end) {
        break;
      }
    }

    // Calcular límites de cambio de mes y de año (verticales y horizontales)
    for (let w = 0; w < weeks.length; w++) {
      for (let d = 0; d < weeks[w].days.length; d++) {
        const day = weeks[w].days[d];
        day.isMonthTopBoundary = (w > 0 && weeks[w - 1].days[d].monthIndex !== day.monthIndex);
        day.isMonthLeftBoundary = (d > 0 && weeks[w].days[d - 1].monthIndex !== day.monthIndex);
        
        // Cambio de Año (Diciembre -> Enero)
        day.isYearBoundaryTop = (w > 0 && weeks[w - 1].days[d].year !== day.year);
        day.isYearBoundaryLeft = (d > 0 && weeks[w].days[d - 1].year !== day.year);
      }
    }

    return weeks;
  },

  /**
   * Divide el array continuo de semanas en páginas según weeksPerPage
   */
  paginateWeeks(weeks, weeksPerPage = 6) {
    const pages = [];
    const count = parseInt(weeksPerPage, 10) || 6;
    
    for (let i = 0; i < weeks.length; i += count) {
      const pageWeeks = weeks.slice(i, i + count);
      
      // Determinar rango de meses cubiertos en esta página
      const monthsSet = new Set();
      let startYear = pageWeeks[0].days[0].year;
      let endYear = pageWeeks[pageWeeks.length - 1].days[6].year;

      pageWeeks.forEach(w => {
        w.days.forEach(d => {
          monthsSet.add(d.monthName);
        });
      });

      const monthsTitle = Array.from(monthsSet).join(' – ');
      const yearTitle = startYear === endYear ? `${startYear}` : `${startYear} / ${endYear}`;

      pages.push({
        pageNumber: pages.length + 1,
        weeks: pageWeeks,
        headerTitle: `${monthsTitle} ${yearTitle}`,
        firstDate: pageWeeks[0].days[0].dateKey,
        lastDate: pageWeeks[pageWeeks.length - 1].days[6].dateKey,
        startWeekNum: pageWeeks[0].isoWeekNum,
        endWeekNum: pageWeeks[pageWeeks.length - 1].isoWeekNum
      });
    }

    return pages;
  }
};
