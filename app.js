(function (root) {
  'use strict';

  // Respaldo validado 100 % idéntico a cliente.json
  const CLIENTE_FALLBACK = {
    slug: 'demo-aura-estetica',
    modo_demo: true,
    banner_demo: 'Sitio de muestra · ¿Quieres una página así para tu negocio por $399?',
    url_publica: 'https://n1ckgz.github.io/demo-aura-estetica/',
    nombre: 'Aura Estética & Nail Studio',
    giro: 'Estética y salón de belleza',
    eslogan: 'Diseño de uñas, colorimetría y cuidado facial pensado para tu rutina.',
    whatsapp_10_digitos: '7561170294',
    direccion: 'Calle de Muestra #24, Col. Ruffo Figueroa, Chilpancingo, Gro.',
    google_maps_url: 'https://maps.google.com/?q=Col+Ruffo+Figueroa+Chilpancingo+Guerrero',
    zona_horaria: 'America/Mexico_City',
    horarios: [
      {
        dias: [1, 2, 3, 4, 5, 6],
        apertura: '09:30',
        cierre: '19:30',
        texto: 'Lun a Sáb: 9:30 AM - 7:30 PM'
      },
      {
        dias: [0],
        apertura: null,
        cierre: null,
        texto: 'Domingo: Cerrado'
      }
    ],
    estilo: {
      tema: 'editorial-marfil-salvia',
      primario: '#A65D57',
      fondo: '#FAF6F1',
      texto: '#1F1A17'
    },
    funciones: {
      carrito_whatsapp: true,
      texto_boton_pedido: 'Agendar cita por WhatsApp'
    },
    catalogo: [
      {
        categoria: 'Uñas',
        nombre: 'Gelish en Manos (1 tono o francés)',
        descripcion: 'Limpieza de cutícula, limado y esmaltado en gel de larga duración. Duración aprox. 50 min.',
        precio: 180,
        imagen: null
      },
      {
        categoria: 'Uñas',
        nombre: 'Uñas Acrílicas Esculturales (Set #2)',
        descripcion: 'Elige estilo: Natural, Francés o Efecto aura. Duración aprox. 90 min.',
        precio: 380,
        imagen: null
      },
      {
        categoria: 'Cabello',
        nombre: 'Corte, Lavado y Brushing',
        descripcion: 'Asesoría de forma según tu rostro, lavado hidratante y estilizado. Duración aprox. 60 min.',
        precio: 260,
        imagen: null
      },
      {
        categoria: 'Cabello',
        nombre: 'Hidratación Profunda + Sellado',
        descripcion: 'Tratamiento reparador para cabello seco o procesado con secado incluido. Duración aprox. 45 min.',
        precio: 320,
        imagen: null
      },
      {
        categoria: 'Cejas y Pestañas',
        nombre: 'Laminado de Cejas + Diseño',
        descripcion: 'Peinado, fijación y perfilado natural con cera suave. Duración aprox. 45 min.',
        precio: 250,
        imagen: null
      },
      {
        categoria: 'Cejas y Pestañas',
        nombre: 'Lifting de Pestañas con Tinte',
        descripcion: 'Curvado natural desde la raíz sin extensiones. Duración aprox. 60 min.',
        precio: 290,
        imagen: null
      },
      {
        categoria: 'Faciales',
        nombre: 'Limpieza Facial Profunda',
        descripcion: 'Vapor, extracción delicada, mascarilla calmante y protección solar. Duración aprox. 60 min.',
        precio: 420,
        imagen: null
      }
    ]
  };

  const DAY_ABBR = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
  const VALID_APPOINTMENT_DAYS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
  const PLANNER_BAR_MAX_MINUTES = 180;

  function parseMinutes(hhmm) {
    if (!hhmm || typeof hhmm !== 'string' || !hhmm.includes(':')) return null;
    const [hours, minutes] = hhmm.split(':').map(Number);
    if (Number.isNaN(hours) || Number.isNaN(minutes)) return null;
    return hours * 60 + minutes;
  }

  function getMexicoCityTimeParts(date = new Date(), timeZone = 'America/Mexico_City') {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone,
      weekday: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23'
    }).formatToParts(date);

    const map = {};
    for (const part of parts) {
      map[part.type] = part.value;
    }
    const dayMap = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
    const day = dayMap[map.weekday];
    const hour = Number(map.hour) % 24;
    const minute = Number(map.minute);

    return {
      day,
      hour,
      minute,
      minutesOfDay: hour * 60 + minute,
      formattedTime: `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`
    };
  }

  function findScheduleForDay(horarios, day) {
    return (horarios || []).find((h) => Array.isArray(h.dias) && h.dias.includes(day)) || null;
  }

  function evaluateEditorialStatus(horarios, date = new Date(), timeZone = 'America/Mexico_City') {
    const current = getMexicoCityTimeParts(date, timeZone);
    const todaySchedule = findScheduleForDay(horarios, current.day);

    if (todaySchedule && todaySchedule.apertura != null && todaySchedule.cierre != null) {
      const openMin = parseMinutes(todaySchedule.apertura);
      const closeMin = parseMinutes(todaySchedule.cierre);

      if (openMin !== null && closeMin !== null) {
        const isOpen =
          todaySchedule.cierre === '23:59'
            ? current.minutesOfDay >= openMin && current.minutesOfDay <= closeMin
            : current.minutesOfDay >= openMin && current.minutesOfDay < closeMin;

        if (isOpen) {
          return {
            isOpen: true,
            statusText: `Estudio abierto · Cierra ${todaySchedule.cierre}`,
            formattedTime: current.formattedTime,
            day: current.day
          };
        }

        if (current.minutesOfDay < openMin) {
          return {
            isOpen: false,
            statusText: `Estudio en descanso · Abre ${todaySchedule.apertura}`,
            formattedTime: current.formattedTime,
            day: current.day
          };
        }
      }
    }

    for (let offset = 1; offset <= 7; offset += 1) {
      const nextDay = (current.day + offset) % 7;
      const nextSchedule = findScheduleForDay(horarios, nextDay);
      if (nextSchedule && nextSchedule.apertura != null) {
        return {
          isOpen: false,
          statusText: `Estudio en descanso · Abre ${DAY_ABBR[nextDay]} ${nextSchedule.apertura}`,
          formattedTime: current.formattedTime,
          day: current.day
        };
      }
    }

    return {
      isOpen: false,
      statusText: 'Estudio en descanso',
      formattedTime: current.formattedTime,
      day: current.day
    };
  }

  function extractStylesFromDescription(descripcion, nombre = '') {
    const descMatch = String(descripcion || '').match(/Elige estilo:\s*([^.]+)/i);
    if (descMatch) {
      return descMatch[1]
        .split(/,|\s+o\s+/i)
        .map((s) => s.trim())
        .filter(Boolean);
    }

    const nameParenMatch = String(nombre || '').match(/\(([^)]*\s+o\s+[^)]*)\)/i);
    if (nameParenMatch) {
      return nameParenMatch[1]
        .split(/\s+o\s+/i)
        .map((s) => {
          const clean = s.trim();
          return clean ? clean.charAt(0).toUpperCase() + clean.slice(1) : '';
        })
        .filter(Boolean);
    }

    return [];
  }

  function extractDurationMinutes(descripcion) {
    const match = String(descripcion || '').match(/Duraci[oó]n aprox\.\s*(\d+)\s*min/i);
    return match ? Number(match[1]) : 0;
  }

  function formatDurationLabel(totalMinutes) {
    const mins = Math.max(0, Math.round(Number(totalMinutes) || 0));
    if (mins < 60) return `${mins} min`;
    const hours = Math.floor(mins / 60);
    const rem = mins % 60;
    return rem === 0 ? `${mins} min (${hours} h)` : `${mins} min (${hours} h ${rem} min)`;
  }

  function calculateDurationBarPercent(totalMinutes) {
    const mins = Math.max(0, Number(totalMinutes) || 0);
    return Math.min(100, Math.round((mins / PLANNER_BAR_MAX_MINUTES) * 100));
  }

  function isValidAppointmentSlot(dayName, timeHHMM) {
    if (!VALID_APPOINTMENT_DAYS.includes(dayName)) return false;
    const mins = parseMinutes(timeHHMM);
    const openMin = parseMinutes('09:30');
    const closeMin = parseMinutes('19:30');
    return mins !== null && mins >= openMin && mins <= closeMin;
  }

  function calculateTotalDuration(cartEntries) {
    return (cartEntries || []).reduce((sum, entry) => {
      const mins = Number(entry.durationMinutes || 0);
      return sum + mins * Number(entry.qty || 0);
    }, 0);
  }

  function formatMXN(amount) {
    return `$${Number(amount).toLocaleString('es-MX')} MXN`;
  }

  function buildWhatsAppBaseUrl(whatsapp10Digits) {
    const cleanDigits = String(whatsapp10Digits || '').replace(/\D/g, '').slice(-10);
    return `https://wa.me/52${cleanDigits}`;
  }

  function formatEntryLabel(entry) {
    return entry.variant ? `${entry.nombre} (${entry.variant})` : entry.nombre;
  }

  function buildOrderWhatsAppUrl(cliente, cartEntries, notes = '', appointment = {}) {
    const base = buildWhatsAppBaseUrl(cliente.whatsapp_10_digitos);
    if (!cartEntries || cartEntries.length === 0) {
      return base;
    }

    const lines = [`Hola, me gustaría agendar cita en *${cliente.nombre}*:`];
    let total = 0;

    for (const entry of cartEntries) {
      const subtotal = entry.precio * entry.qty;
      total += subtotal;
      const minsNote = entry.durationMinutes ? ` · ${entry.durationMinutes * entry.qty} min` : '';
      lines.push(
        `• ${entry.qty}x ${formatEntryLabel(entry)} (${formatMXN(entry.precio)} c/u${minsNote}) = ${formatMXN(subtotal)}`
      );
    }

    const totalMinutes = calculateTotalDuration(cartEntries);
    const day = appointment.day && VALID_APPOINTMENT_DAYS.includes(appointment.day)
      ? appointment.day
      : VALID_APPOINTMENT_DAYS[0];
    const time = appointment.time && isValidAppointmentSlot(day, appointment.time)
      ? appointment.time
      : '11:00';

    lines.push('');
    lines.push(`Duración estimada: ${formatDurationLabel(totalMinutes)}`);
    lines.push(`Día y horario preferido: ${day} a las ${time} hrs`);

    const trimmedNotes = String(notes || '').trim();
    if (trimmedNotes) {
      lines.push(`Notas: ${trimmedNotes}`);
    }

    lines.push('');
    lines.push(`*Total estimado: ${formatMXN(total)}*`);

    return `${base}?text=${encodeURIComponent(lines.join('\n'))}`;
  }

  function escapeHtml(text) {
    return String(text)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function getCategoryLineIconSvg(category) {
    switch (category) {
      case 'Uñas':
        return `<svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M8 14V7a4 4 0 018 0v7M7 14h10v4a2 2 0 01-2 2H9a2 2 0 01-2-2v-4z"/></svg>`;
      case 'Cabello':
        return `<svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M6 19c2-5 4-9 6-14 2 5 4 9 6 14M9 14c2-1 4-1 6 0"/></svg>`;
      case 'Cejas y Pestañas':
        return `<svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M3 12c3-4 6-6 9-6s6 2 9 6c-3 4-6 6-9 6s-6-2-9-6z"/><circle cx="12" cy="12" r="2.2"/></svg>`;
      case 'Faciales':
        return `<svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M5 19c8 0 14-6 14-14-8 0-14 6-14 14z"/><path stroke-linecap="round" stroke-linejoin="round" d="M5 19l7-7"/></svg>`;
      default:
        return `<svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z"/></svg>`;
    }
  }

  // Medallón SVG line-art propio por cada uno de los 7 servicios
  function getServiceMedallionSvg(serviceName) {
    switch (serviceName) {
      case 'Gelish en Manos (1 tono o francés)':
        // Esmalte / uñas gelish
        return `<svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M9 3h6v5H9V3zM7 11a2 2 0 012-2h6a2 2 0 012 2v8a2 2 0 01-2 2H9a2 2 0 01-2-2v-8z"/><path stroke-linecap="round" stroke-linejoin="round" d="M10 14h4"/></svg>`;
      case 'Uñas Acrílicas Esculturales (Set #2)':
        // Uña escultural / destello
        return `<svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M8 20v-7a4 4 0 018 0v7M10 13.5c1.2-.8 2.8-.8 4 0"/><path stroke-linecap="round" stroke-linejoin="round" d="M12 3v3M6.5 5.5l2 2M17.5 5.5l-2 2"/></svg>`;
      case 'Corte, Lavado y Brushing':
        // Tijeras estilizadas
        return `<svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="7" cy="17" r="2.5"/><circle cx="17" cy="17" r="2.5"/><path stroke-linecap="round" stroke-linejoin="round" d="M8.8 15.2L17 4M15.2 15.2L7 4"/></svg>`;
      case 'Hidratación Profunda + Sellado':
        // Gota hidratante capilar
        return `<svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M12 3.5C12 3.5 6 10.2 6 14.5a6 6 0 1012 0C18 10.2 12 3.5 12 3.5z"/><path stroke-linecap="round" stroke-linejoin="round" d="M9.5 15.2a2.8 2.8 0 002.5 2.5"/></svg>`;
      case 'Laminado de Cejas + Diseño':
        // Ceja estilizada y destello
        return `<svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M4 13c2.5-3.2 6-4.5 9.5-3.8 2.4.5 4.6 1.6 6.5 3.3"/><path stroke-linecap="round" stroke-linejoin="round" d="M7.5 10.5l1-2.5M11.5 9.2l.5-2.7M15.5 10l1.2-2.2"/></svg>`;
      case 'Lifting de Pestañas con Tinte':
        // Ojo / pestaña curva
        return `<svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M3 13c3-4 6-6 9-6s6 2 9 6c-3 3.5-6 5-9 5s-6-1.5-9-5z"/><circle cx="12" cy="12.5" r="2"/><path stroke-linecap="round" stroke-linejoin="round" d="M7 7.5L5.5 5M12 6V3.5M17 7.5L18.5 5"/></svg>`;
      case 'Limpieza Facial Profunda':
        // Rostro / hoja calmante
        return `<svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M5 19c8 0 14-6 14-14-8 0-14 6-14 14z"/><path stroke-linecap="round" stroke-linejoin="round" d="M5 19l7-7M10 14h3"/></svg>`;
      default:
        return `<svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z"/></svg>`;
    }
  }

  function getStatusEmblemSvg(isOpen) {
    if (isOpen) {
      return `
        <svg class="w-5 h-5 text-[#A65D57]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
          <path stroke-linecap="round" stroke-linejoin="round" d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z"/>
          <path stroke-linecap="round" stroke-linejoin="round" d="M18.5 16.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8.8-2.2z"/>
        </svg>`;
    }
    return `
      <svg class="w-5 h-5 text-[#1F1A17]/55" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
        <path stroke-linecap="round" stroke-linejoin="round" d="M20 14.5A8 8 0 019.5 4a8 8 0 1010.5 10.5z"/>
      </svg>`;
  }

  function initApp(cliente) {
    const storageKey = `websfactory_cart_${cliente.slug}`;
    let activeCategory = 'Todos';
    const selectedVariantByIndex = new Map();
    const cartMap = new Map();
    let selectedDay = 'Lunes';
    let selectedTime = '11:00';

    cliente.catalogo.forEach((item, index) => {
      const styles = extractStylesFromDescription(item.descripcion, item.nombre);
      if (styles.length > 0) {
        selectedVariantByIndex.set(index, styles[0]);
      }
    });

    try {
      const saved = root.localStorage ? root.localStorage.getItem(storageKey) : null;
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          for (const entry of parsed) {
            const idx = cliente.catalogo.findIndex((p) => p.nombre === entry.nombre);
            if (idx !== -1 && Number(entry.qty) > 0) {
              const variant = entry.variant || '';
              cartMap.set(`${idx}::${variant}`, {
                index: idx,
                variant,
                qty: Math.floor(Number(entry.qty))
              });
            }
          }
        }
      }
    } catch (_) {
      // Ignorar almacenamiento bloqueado
    }

    function saveCart() {
      try {
        if (!root.localStorage) return;
        const payload = [];
        for (const item of cartMap.values()) {
          const prod = cliente.catalogo[item.index];
          if (prod && item.qty > 0) {
            payload.push({
              nombre: prod.nombre,
              variant: item.variant || '',
              qty: item.qty
            });
          }
        }
        root.localStorage.setItem(storageKey, JSON.stringify(payload));
      } catch (_) {
        // Ignorar errores de almacenamiento
      }
    }

    // Importante: no renderizar el texto de giro en el DOM visible
    function renderStaticInfo() {
      const banner = document.getElementById('demo-banner');
      const bannerText = document.getElementById('demo-banner-text');
      const bannerCta = document.getElementById('demo-banner-cta');

      if (banner) banner.classList.toggle('hidden', !cliente.modo_demo);
      if (bannerText && cliente.banner_demo) bannerText.textContent = cliente.banner_demo;
      if (bannerCta) {
        const demoMsg = `Hola, vi el sitio de muestra de ${cliente.nombre} y quiero una página así para mi negocio por $399.`;
        bannerCta.href = `${buildWhatsAppBaseUrl(cliente.whatsapp_10_digitos)}?text=${encodeURIComponent(demoMsg)}`;
      }

      const textBindings = {
        'nav-nombre': cliente.nombre,
        'hero-nombre': cliente.nombre,
        'hero-eslogan': cliente.eslogan,
        'hero-direccion': cliente.direccion,
        'location-address': cliente.direccion,
        'qr-url-label': cliente.url_publica,
        'footer-nombre': cliente.nombre,
        'footer-direccion': cliente.direccion
      };

      for (const [id, value] of Object.entries(textBindings)) {
        const el = document.getElementById(id);
        if (el && value) el.textContent = value;
      }

      if (cliente.google_maps_url) {
        for (const mapId of ['hero-maps-link', 'location-maps-link']) {
          const mapEl = document.getElementById(mapId);
          if (mapEl) mapEl.href = cliente.google_maps_url;
        }
      }

      const hoursList = document.getElementById('hours-list');
      if (hoursList && Array.isArray(cliente.horarios)) {
        hoursList.innerHTML = cliente.horarios
          .map(
            (h, i) => `
            <li class="${i > 0 ? 'text-[#1F1A17]/55' : ''}">
              ${escapeHtml(h.texto)}
            </li>`
          )
          .join('');
      }
    }

    function updateStatus() {
      const status = evaluateEditorialStatus(
        cliente.horarios,
        new Date(),
        cliente.zona_horaria || 'America/Mexico_City'
      );

      const iconWrap = document.getElementById('status-icon-wrap');
      const textEl = document.getElementById('status-editorial-text');
      if (iconWrap) iconWrap.innerHTML = getStatusEmblemSvg(status.isOpen);
      if (textEl) {
        textEl.textContent = status.statusText;
        textEl.className = status.isOpen
          ? 'tabular-nums font-medium text-[#1F1A17]'
          : 'tabular-nums font-medium text-[#1F1A17]/65';
      }

      const clockEl = document.getElementById('mexico-clock');
      if (clockEl) {
        clockEl.textContent = `Hora en ${cliente.zona_horaria || 'America/Mexico_City'}: ${status.formattedTime} hrs`;
      }
    }

    function setupScrollReveal() {
      const blocks = document.querySelectorAll('.reveal-block');
      if (!blocks.length) return;
      const prefersReduced =
        typeof root.matchMedia === 'function' &&
        root.matchMedia('(prefers-reduced-motion: reduce)').matches;

      if (prefersReduced || typeof IntersectionObserver !== 'function') {
        blocks.forEach((b) => b.classList.add('is-visible'));
        return;
      }

      const observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) {
              entry.target.classList.add('is-visible');
              observer.unobserve(entry.target);
            }
          }
        },
        { threshold: 0.08 }
      );
      blocks.forEach((b) => observer.observe(b));
    }

    function renderCategoryTabs() {
      const container = document.getElementById('category-tabs');
      if (!container) return;

      const categories = ['Todos'];
      for (const item of cliente.catalogo) {
        if (!categories.includes(item.categoria)) {
          categories.push(item.categoria);
        }
      }

      container.innerHTML = categories
        .map((cat) => {
          const active = cat === activeCategory;
          const classes = active
            ? 'inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold border border-[#A65D57] bg-[#A65D57] text-[#FAF6F1] shadow-sm whitespace-nowrap cursor-pointer transition active:scale-95'
            : 'inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-medium border border-[#1F1A17]/15 bg-[#FFFDF9] text-[#1F1A17]/75 hover:border-[#A65D57]/60 hover:text-[#1F1A17] whitespace-nowrap cursor-pointer transition active:scale-95';
          const icon = cat === 'Todos' ? '' : getCategoryLineIconSvg(cat);
          return `<button type="button" data-category="${escapeHtml(cat)}" class="${classes}" role="tab" aria-selected="${active}">${icon}<span>${escapeHtml(cat)}</span></button>`;
        })
        .join('');

      container.querySelectorAll('[data-category]').forEach((btn) => {
        btn.addEventListener('click', () => {
          activeCategory = btn.getAttribute('data-category') || 'Todos';
          renderCategoryTabs();
          renderMenu();
        });
      });
    }

    function getItemQty(index, variant = '') {
      const entry = cartMap.get(`${index}::${variant}`);
      return entry ? entry.qty : 0;
    }

    function renderMenu() {
      const container = document.getElementById('menu-sections');
      const countEl = document.getElementById('catalog-count');
      if (!container) return;

      const indexed = cliente.catalogo
        .map((item, index) => ({ item, index }))
        .filter(({ item }) => activeCategory === 'Todos' || item.categoria === activeCategory);

      if (countEl) {
        countEl.textContent = `${indexed.length} ${indexed.length === 1 ? 'servicio' : 'servicios'}`;
      }

      const groups = new Map();
      for (const entry of indexed) {
        if (!groups.has(entry.item.categoria)) {
          groups.set(entry.item.categoria, []);
        }
        groups.get(entry.item.categoria).push(entry);
      }

      container.innerHTML = Array.from(groups.entries())
        .map(([categoryName, entries]) => {
          const cardsHtml = entries
            .map(({ item, index }) => {
              const styles = extractStylesFromDescription(item.descripcion, item.nombre);
              const activeStyle = styles.length > 0 ? selectedVariantByIndex.get(index) || styles[0] : '';
              const qty = getItemQty(index, activeStyle);
              const mins = extractDurationMinutes(item.descripcion);

              const cardHighlight =
                qty > 0
                  ? 'border-[#A65D57]/60 bg-[#FBF4EE] shadow-md'
                  : 'border-[#1F1A17]/12 bg-[#FFFDF9] shadow-sm hover:border-[#A65D57]/45';

              const styleSelectorHtml =
                styles.length > 0
                  ? `
                  <div class="flex flex-wrap items-center gap-2 text-xs pt-2" role="group" aria-label="Selector de estilo para ${escapeHtml(item.nombre)}">
                    <span class="text-[#1F1A17]/55 mr-1">Estilo:</span>
                    ${styles
                      .map((st) => {
                        const isSelected = st === activeStyle;
                        const btnClass = isSelected
                          ? 'rounded-lg px-2.5 py-1 border border-[#A65D57] text-[#FAF6F1] bg-[#A65D57] font-medium cursor-pointer transition active:scale-95'
                          : 'rounded-lg px-2.5 py-1 border border-[#1F1A17]/20 bg-white text-[#1F1A17]/75 hover:border-[#A65D57]/60 cursor-pointer transition active:scale-95';
                        return `<button type="button" data-style-index="${index}" data-style-value="${escapeHtml(st)}" class="${btnClass}" aria-pressed="${isSelected}">${escapeHtml(st)}</button>`;
                      })
                      .join('')}
                  </div>`
                  : '';

              const actionHtml =
                qty > 0
                  ? `
                  <div class="inline-flex items-center gap-1.5 rounded-xl border border-[#A65D57]/35 bg-white p-1 tabular-nums">
                    <button type="button" data-dec-index="${index}" data-item-variant="${escapeHtml(activeStyle)}" aria-label="Disminuir cantidad de ${escapeHtml(item.nombre)}" class="w-8 h-8 rounded-lg border border-[#1F1A17]/15 hover:border-[#A65D57] text-[#1F1A17] text-sm font-semibold cursor-pointer transition active:scale-95">−</button>
                    <span class="w-6 text-center text-sm font-semibold text-[#1F1A17]">${qty}</span>
                    <button type="button" data-inc-index="${index}" data-item-variant="${escapeHtml(activeStyle)}" aria-label="Aumentar cantidad de ${escapeHtml(item.nombre)}" class="w-8 h-8 rounded-lg bg-[#A65D57] hover:bg-[#8e4e49] text-[#FAF6F1] text-sm font-semibold cursor-pointer transition active:scale-95">+</button>
                  </div>`
                  : `
                  <button type="button" data-add-index="${index}" data-item-variant="${escapeHtml(activeStyle)}" class="inline-flex items-center gap-1.5 rounded-xl bg-[#A65D57]/12 hover:bg-[#A65D57] border border-[#A65D57]/35 text-[#A65D57] hover:text-[#FAF6F1] px-4 py-2 text-xs font-semibold tracking-wide transition active:scale-95 cursor-pointer">
                    <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M12 5v14M5 12h14"/></svg>
                    <span>Agregar</span>
                  </button>`;

              return `
                <article class="group rounded-2xl border p-5 sm:p-6 transition-all duration-200 hover:-translate-y-1 hover:shadow-lg flex flex-col justify-between gap-5 ${cardHighlight}">
                  <div class="flex items-start gap-4">
                    <div class="w-12 h-12 rounded-2xl bg-[#A65D57]/10 border border-[#A65D57]/25 text-[#A65D57] flex items-center justify-center shrink-0 transition-all duration-200 group-hover:scale-105 group-hover:bg-[#A65D57]/15 group-hover:border-[#A65D57]/45">
                      ${getServiceMedallionSvg(item.nombre)}
                    </div>
                    <div class="min-w-0 flex-1 space-y-1.5">
                      <div class="flex items-baseline justify-between gap-3">
                        <h4 class="font-editorial text-xl font-medium text-[#1F1A17] leading-snug">${escapeHtml(item.nombre)}</h4>
                      </div>
                      <p class="text-sm text-[#1F1A17]/70 leading-relaxed">${escapeHtml(item.descripcion)}</p>
                      ${styleSelectorHtml}
                    </div>
                  </div>

                  <div class="pt-4 border-t border-[#1F1A17]/10 flex items-center justify-between gap-4">
                    <div class="tabular-nums">
                      <span class="text-lg font-semibold text-[#1F1A17]">${formatMXN(item.precio)}</span>
                      ${mins ? `<span class="block text-[11px] text-[#1F1A17]/55">Aprox. ${mins} min</span>` : ''}
                    </div>
                    ${actionHtml}
                  </div>
                </article>`;
            })
            .join('');

          return `
            <div class="menu-category-group reveal-block is-visible space-y-4">
              <h3 class="font-editorial text-xl font-medium text-[#A65D57] pb-2.5 border-b border-[#1F1A17]/12 flex items-center gap-2.5">
                <span class="w-7 h-7 rounded-lg bg-[#A65D57]/12 border border-[#A65D57]/25 flex items-center justify-center">
                  ${getCategoryLineIconSvg(categoryName)}
                </span>
                <span>${escapeHtml(categoryName)}</span>
              </h3>
              <div class="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">${cardsHtml}</div>
            </div>`;
        })
        .join('');

      container.querySelectorAll('[data-style-index]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const idx = Number(btn.getAttribute('data-style-index'));
          const val = btn.getAttribute('data-style-value') || '';
          selectedVariantByIndex.set(idx, val);
          renderMenu();
        });
      });

      container.querySelectorAll('[data-add-index], [data-inc-index]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const idx = Number(btn.getAttribute('data-add-index') ?? btn.getAttribute('data-inc-index'));
          const variant = btn.getAttribute('data-item-variant') || '';
          updateCartItem(idx, variant, 1);
        });
      });

      container.querySelectorAll('[data-dec-index]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const idx = Number(btn.getAttribute('data-dec-index'));
          const variant = btn.getAttribute('data-item-variant') || '';
          updateCartItem(idx, variant, -1);
        });
      });
    }

    function getCartEntries() {
      const entries = [];
      for (const [key, entry] of cartMap.entries()) {
        const prod = cliente.catalogo[entry.index];
        if (prod && entry.qty > 0) {
          entries.push({
            key,
            index: entry.index,
            nombre: prod.nombre,
            precio: prod.precio,
            durationMinutes: extractDurationMinutes(prod.descripcion),
            variant: entry.variant || '',
            qty: entry.qty
          });
        }
      }
      return entries;
    }

    function openDrawer() {
      const rootEl = document.getElementById('cart-drawer-root');
      const panelEl = document.getElementById('cart-drawer-panel');
      if (!rootEl || !panelEl) return;
      rootEl.classList.remove('hidden');
      rootEl.setAttribute('aria-hidden', 'false');
      if (typeof requestAnimationFrame === 'function') {
        requestAnimationFrame(() => panelEl.classList.remove('translate-x-full'));
      } else {
        panelEl.classList.remove('translate-x-full');
      }
    }

    function closeDrawer() {
      const rootEl = document.getElementById('cart-drawer-root');
      const panelEl = document.getElementById('cart-drawer-panel');
      if (!rootEl || !panelEl) return;
      panelEl.classList.add('translate-x-full');
      rootEl.setAttribute('aria-hidden', 'true');
      setTimeout(() => {
        if (panelEl.classList.contains('translate-x-full')) {
          rootEl.classList.add('hidden');
        }
      }, 200);
    }

    function renderPlannerAndCart() {
      const floatingBar = document.getElementById('floating-cart-bar');
      const floatingCount = document.getElementById('floating-cart-count');
      const floatingTotal = document.getElementById('floating-cart-total');
      const drawerItems = document.getElementById('drawer-items');
      const drawerTotal = document.getElementById('drawer-total');
      const drawerDuration = document.getElementById('drawer-duration');
      const drawerSchedule = document.getElementById('drawer-schedule');
      const plannerTotalEl = document.getElementById('planner-duration-total');
      const plannerDetailEl = document.getElementById('planner-duration-detail');
      const plannerSummaryEl = document.getElementById('planner-summary-line');
      const plannerBarEl = document.getElementById('planner-duration-bar');
      const plannerFillEl = document.getElementById('planner-duration-fill');
      const waBtn = document.getElementById('whatsapp-order-btn');
      const notesInput = document.getElementById('order-notes');

      const entries = getCartEntries();
      const totalItems = entries.reduce((sum, e) => sum + e.qty, 0);
      const totalAmount = entries.reduce((sum, e) => sum + e.precio * e.qty, 0);
      const totalMinutes = calculateTotalDuration(entries);
      const durationLabel = formatDurationLabel(totalMinutes);
      const barPct = calculateDurationBarPercent(totalMinutes);

      if (plannerTotalEl) {
        plannerTotalEl.textContent = durationLabel;
      }
      if (plannerDetailEl) {
        plannerDetailEl.textContent =
          totalItems === 0
            ? 'Agrega servicios de la carta para sumar sus minutos reales.'
            : `${totalItems} ${totalItems === 1 ? 'tratamiento seleccionado' : 'tratamientos seleccionados'} · cálculo exacto con tiempos de la carta.`;
      }
      if (plannerSummaryEl) {
        plannerSummaryEl.textContent = `Selección: ${selectedDay} · ${selectedTime} hrs`;
      }
      if (plannerBarEl) {
        plannerBarEl.setAttribute('aria-valuenow', String(Math.min(totalMinutes, PLANNER_BAR_MAX_MINUTES)));
      }
      if (plannerFillEl) {
        plannerFillEl.style.width = `${barPct}%`;
      }

      if (floatingBar) {
        floatingBar.classList.toggle('hidden', totalItems === 0);
      }
      if (floatingCount) {
        floatingCount.textContent = `${totalItems} ${totalItems === 1 ? 'servicio' : 'servicios'} · ${totalMinutes} min`;
      }
      if (floatingTotal) {
        floatingTotal.textContent = formatMXN(totalAmount);
      }
      if (drawerTotal) {
        drawerTotal.textContent = formatMXN(totalAmount);
      }
      if (drawerDuration) {
        drawerDuration.textContent = durationLabel;
      }
      if (drawerSchedule) {
        drawerSchedule.textContent = `${selectedDay} · ${selectedTime} hrs`;
      }

      if (drawerItems) {
        if (entries.length === 0) {
          drawerItems.innerHTML =
            '<p class="text-sm text-[#1F1A17]/60 py-8 text-center">No hay tratamientos seleccionados.</p>';
        } else {
          drawerItems.innerHTML = entries
            .map(
              (entry) => `
              <div class="py-4 flex items-center justify-between gap-3">
                <div class="min-w-0">
                  <p class="font-editorial text-base font-medium text-[#1F1A17] truncate">${escapeHtml(entry.nombre)}</p>
                  ${entry.variant ? `<p class="text-xs text-[#A65D57] font-medium">Estilo: ${escapeHtml(entry.variant)}</p>` : ''}
                  <p class="text-xs text-[#1F1A17]/65 tabular-nums">${formatMXN(entry.precio)} c/u · ${entry.durationMinutes * entry.qty} min · ${formatMXN(entry.precio * entry.qty)}</p>
                </div>
                <div class="flex items-center gap-1.5 shrink-0 tabular-nums">
                  <button type="button" data-drawer-dec="${escapeHtml(entry.key)}" aria-label="Disminuir cantidad" class="w-7 h-7 rounded-lg border border-[#1F1A17]/20 hover:border-[#A65D57] text-sm cursor-pointer transition active:scale-95">−</button>
                  <span class="w-5 text-center text-sm font-semibold">${entry.qty}</span>
                  <button type="button" data-drawer-inc="${escapeHtml(entry.key)}" aria-label="Aumentar cantidad" class="w-7 h-7 rounded-lg border border-[#1F1A17]/20 hover:border-[#A65D57] text-sm cursor-pointer transition active:scale-95">+</button>
                  <button type="button" data-drawer-rm="${escapeHtml(entry.key)}" aria-label="Quitar servicio" class="ml-1 text-xs text-[#1F1A17]/50 hover:text-[#A65D57] px-1 cursor-pointer">✕</button>
                </div>
              </div>`
            )
            .join('');

          drawerItems.querySelectorAll('[data-drawer-dec]').forEach((btn) => {
            btn.addEventListener('click', () => {
              const entry = cartMap.get(btn.getAttribute('data-drawer-dec'));
              if (entry) updateCartItem(entry.index, entry.variant, -1);
            });
          });
          drawerItems.querySelectorAll('[data-drawer-inc]').forEach((btn) => {
            btn.addEventListener('click', () => {
              const entry = cartMap.get(btn.getAttribute('data-drawer-inc'));
              if (entry) updateCartItem(entry.index, entry.variant, 1);
            });
          });
          drawerItems.querySelectorAll('[data-drawer-rm]').forEach((btn) => {
            btn.addEventListener('click', () => {
              cartMap.delete(btn.getAttribute('data-drawer-rm'));
              saveCart();
              renderMenu();
              renderPlannerAndCart();
              if (cartMap.size === 0) closeDrawer();
            });
          });
        }
      }

      if (waBtn) {
        const label =
          (cliente.funciones && cliente.funciones.texto_boton_pedido) ||
          'Agendar cita por WhatsApp';
        waBtn.textContent = label;
        if (entries.length === 0) {
          waBtn.href = buildWhatsAppBaseUrl(cliente.whatsapp_10_digitos);
          waBtn.setAttribute('aria-disabled', 'true');
          waBtn.classList.add('opacity-50', 'pointer-events-none');
        } else {
          const notes = notesInput ? notesInput.value : '';
          waBtn.href = buildOrderWhatsAppUrl(cliente, entries, notes, {
            day: selectedDay,
            time: selectedTime
          });
          waBtn.setAttribute('aria-disabled', 'false');
          waBtn.classList.remove('opacity-50', 'pointer-events-none');
        }
      }
    }

    function updateCartItem(index, variant, delta) {
      if (index < 0 || index >= cliente.catalogo.length) return;
      const key = `${index}::${variant || ''}`;
      const existing = cartMap.get(key);
      const nextQty = (existing ? existing.qty : 0) + delta;

      if (nextQty <= 0) {
        cartMap.delete(key);
      } else {
        cartMap.set(key, { index, variant: variant || '', qty: nextQty });
      }

      saveCart();
      renderMenu();
      renderPlannerAndCart();
      if (cartMap.size === 0) {
        closeDrawer();
      }
    }

    function clearCart() {
      cartMap.clear();
      saveCart();
      renderMenu();
      renderPlannerAndCart();
      closeDrawer();
    }

    const openDrawerBtn = document.getElementById('open-drawer-btn');
    const closeDrawerBtn = document.getElementById('close-drawer-btn');
    const backdropEl = document.getElementById('cart-backdrop');
    const clearBtn = document.getElementById('clear-cart-btn');
    const notesInput = document.getElementById('order-notes');
    const daySelect = document.getElementById('planner-day');
    const timeSelect = document.getElementById('planner-time');

    if (daySelect) {
      daySelect.value = selectedDay;
      daySelect.addEventListener('change', () => {
        if (VALID_APPOINTMENT_DAYS.includes(daySelect.value)) {
          selectedDay = daySelect.value;
        } else {
          daySelect.value = selectedDay;
        }
        renderPlannerAndCart();
      });
    }

    if (timeSelect) {
      timeSelect.value = selectedTime;
      timeSelect.addEventListener('change', () => {
        if (isValidAppointmentSlot(selectedDay, timeSelect.value)) {
          selectedTime = timeSelect.value;
        } else {
          timeSelect.value = selectedTime;
        }
        renderPlannerAndCart();
      });
    }

    if (openDrawerBtn) openDrawerBtn.addEventListener('click', openDrawer);
    if (closeDrawerBtn) closeDrawerBtn.addEventListener('click', closeDrawer);
    if (backdropEl) backdropEl.addEventListener('click', closeDrawer);
    if (clearBtn) clearBtn.addEventListener('click', clearCart);
    if (notesInput) notesInput.addEventListener('input', renderPlannerAndCart);

    if (typeof document !== 'undefined') {
      document.addEventListener('keydown', (evt) => {
        if (evt.key === 'Escape') {
          closeDrawer();
        }
      });
    }

    renderStaticInfo();
    renderCategoryTabs();
    renderMenu();
    renderPlannerAndCart();
    updateStatus();
    setupScrollReveal();
    setInterval(updateStatus, 30000);
  }

  async function bootstrap() {
    let cliente = CLIENTE_FALLBACK;
    try {
      if (typeof fetch === 'function' && root.location && root.location.protocol !== 'file:') {
        const res = await fetch('./cliente.json', { cache: 'no-store' });
        if (res.ok) {
          const data = await res.json();
          if (data && data.slug === CLIENTE_FALLBACK.slug && Array.isArray(data.catalogo)) {
            cliente = data;
          }
        }
      }
    } catch (_) {
      // Respaldo validado si se abre localmente sin servidor HTTP
    }
    initApp(cliente);
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', bootstrap);
    } else {
      bootstrap();
    }
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
      CLIENTE_FALLBACK,
      VALID_APPOINTMENT_DAYS,
      PLANNER_BAR_MAX_MINUTES,
      parseMinutes,
      getMexicoCityTimeParts,
      evaluateEditorialStatus,
      extractStylesFromDescription,
      extractDurationMinutes,
      formatDurationLabel,
      calculateDurationBarPercent,
      isValidAppointmentSlot,
      calculateTotalDuration,
      getServiceMedallionSvg,
      formatMXN,
      buildWhatsAppBaseUrl,
      buildOrderWhatsAppUrl
    };
  }
})(typeof window !== 'undefined' ? window : globalThis);