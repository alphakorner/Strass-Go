
(function(){
  "use strict";

  /* ── constantes ── */
  var CTS_CACHE_TTL = 60000;
  var CTS_AUTO_REFRESH = 60000;
  var _ctsTimer = null;
  var _ctsFilter = "all";
  var _ctsData = null;

  /* ── couleurs officielles CTS ── */
  var TRAM_COLORS = {
    A:"#E2001A", B:"#009FE3", C:"#F39200",
    D:"#50AF31", E:"#A04199", F:"#E5007D"
  };

  /* ── utilitaire : appel proxy ── */
  function ctsGet(path){
    return fetch(PROXY + path, { signal: AbortSignal.timeout(12000) })
      .then(function(r){
        if(!r.ok) throw new Error("HTTP "+r.status);
        return r.json();
      });
  }

  /* ── charge toutes les données ── */
  function ctsLoadLines(force){
    var sec = document.getElementById("cts-live-sec");
    if(!sec) return;

    // Anti-double déclenchement
    var btn = document.getElementById("cts-refresh");
    if(btn && btn.classList.contains("loading") && !force) return;

    // Cache valide ?
    if(!force && _ctsData && (Date.now() - _ctsData.ts < CTS_CACHE_TTL)){
      ctsRender(_ctsData);
      return;
    }

    // État chargement
    var skel = document.getElementById("cts-skeleton");
    var list = document.getElementById("cts-lines-list");
    if(skel) skel.style.display = "flex";
    if(list){ list.querySelectorAll(".cts-line-card,.cts-empty,.cts-alerts-row").forEach(function(el){ el.remove(); }); }
    if(btn){ btn.classList.add("loading"); }

    // Appels parallèles : lignes + messages trafic uniquement (plus d'estimated-timetable)
    var pLines = ctsGet("/siri/2.0/lines-discovery").catch(function(){ return null; });
    var pMsg   = ctsGet("/siri/2.0/general-message").catch(function(){ return null; });

    Promise.all([pLines, pMsg]).then(function(results){
      var dataLines = results[0];
      var dataMsg   = results[1];

      // ── Parser les lignes ──────────────────────────────────────────
      var lines = [];
      try {
        var sd = dataLines && (dataLines.ServiceDelivery ||
                 (dataLines.Siri && dataLines.Siri.ServiceDelivery));
        var ld = sd && (sd.LinesDelivery || (Array.isArray(sd.LinesDelivery) ? sd.LinesDelivery[0] : null));
        // Certaines réponses enveloppent dans un tableau
        if(!ld && Array.isArray(sd)) ld = sd[0];
        var annotated = ld && (ld.AnnotatedLineRef || ld.annotatedLineRef);
        if(Array.isArray(annotated)){
          annotated.forEach(function(l){
            var ref  = deepStr(l.LineRef  || l.lineRef  || "");
            var name = deepStr(l.LineName || l.lineName || (l.Extension && l.Extension.LineName) || ref);
            if(!ref) return;
            lines.push({ ref: ref, name: name });
          });
        }
      } catch(e){ console.warn("CTS lines parse:", e); }

      // Fallback trams A-F si l'API lines-discovery ne répond pas
      if(lines.length === 0){
        ["A","B","C","D","E","F"].forEach(function(l){
          lines.push({ ref:"CTS:Line:TRAM_"+l, name: l });
        });
      }

      // ── Parser les messages trafic (general-message) ───────────────
      var alerts = [];
      try {
        var sd2 = dataMsg && (dataMsg.ServiceDelivery ||
                  (dataMsg.Siri && dataMsg.Siri.ServiceDelivery));
        var gms = sd2 && (sd2.GeneralMessageDelivery);
        if(!gms) gms = sd2 && Array.isArray(sd2) ? sd2 : (sd2 ? [sd2] : []);
        if(!Array.isArray(gms)) gms = [gms];

        gms.forEach(function(delivery){
          if(!delivery) return;
          var msgs = delivery.InfoMessage || delivery.infoMessage || [];
          if(!Array.isArray(msgs)) msgs = [msgs];

          msgs.forEach(function(msg){
            if(!msg) return;

            // Extraire le texte du message — SIRI general-message a plusieurs structures
            var txt = "";

            // Structure 1 : msg.Content.Message[].MessageText
            var content = msg.Content || msg.content ||
                          (msg.InfoMessageStructure && msg.InfoMessageStructure.Content) || {};
            if(content){
              var msgArr = content.Message || content.message;
              if(Array.isArray(msgArr)){
                txt = msgArr.map(function(m){
                  return deepStr(m && (m.MessageText || m.messageText || m));
                }).filter(Boolean).join(" — ");
              } else if(msgArr){
                txt = deepStr(msgArr.MessageText || msgArr.messageText || msgArr);
              }
              // Structure 2 : content directement string
              if(!txt && typeof content === "string") txt = content;
              // Structure 3 : SituationSimpleRef (code de situation)
              if(!txt) txt = deepStr(content.SituationSimpleRef || content.situationSimpleRef || "");
            }

            // Structure 4 : msg.InfoMessageStructure.Content (autre imbrication)
            if(!txt){
              var ims = msg.InfoMessageStructure;
              if(ims) txt = deepStr(ims.Content || ims.content || "");
            }

            // Nettoyer les placeholders techniques
            if(!txt || /^\[?object/i.test(txt) || txt.length < 3) return;

            // Lignes concernées par ce message
            var lineRefs = [];
            try {
              var lr = (content && (content.LineRef || content.lineRef)) ||
                       (msg.LineRef || msg.lineRef);
              if(lr) lineRefs = Array.isArray(lr) ? lr.map(deepStr) : [deepStr(lr)];
            } catch(e){}

            // Type de message : perturbation / info / travaux
            var chan = deepStr(msg.InfoChannelRef || msg.infoChannelRef || "");
            var itype = "info";
            /* « arrêt » seul = nom d'arrêt (ex. « arrêt Broglie ») → pas une perturbation ; on ne retient que les vraies interruptions */
            if(/perturb|incident|interromp|interrupt|suspendu|supprim|annul|arrêt\s+(?:total|de\s+(?:la\s+)?(?:circulation|service|desserte))/i.test(txt+chan)) itype = "disruption";
            else if(/travaux|chantier|déviation|déviation/i.test(txt+chan)) itype = "works";
            else if(/retard|delay/i.test(txt+chan)) itype = "delay";
            else if(/marché|noël|fête|événement|event/i.test(txt+chan)) itype = "event";

            alerts.push({ text: txt.trim(), lineRefs: lineRefs, type: itype, chan: chan });
          });
        });
      } catch(e){ console.warn("CTS alerts parse:", e); }

      // Dédoublonner les alertes sur le texte
      var seen = {};
      alerts = alerts.filter(function(a){
        var k = a.text.substring(0,80);
        if(seen[k]) return false;
        seen[k] = true;
        return true;
      });

      // Marquer les lignes perturbées
      var disruptedRefs = {};
      alerts.forEach(function(a){
        a.lineRefs.forEach(function(r){ disruptedRefs[r] = true; });
      });
      lines.forEach(function(l){
        l.disrupted = !!disruptedRefs[l.ref];
        // Alertes spécifiques à cette ligne
        l.alerts = alerts.filter(function(a){
          return a.lineRefs.length === 0 || a.lineRefs.indexOf(l.ref) !== -1;
        });
      });

      _ctsData = { lines: lines, alerts: alerts, ts: Date.now() };
      ctsRender(_ctsData);

    }).catch(function(err){
      console.warn("CTS Live erreur:", err);
      ctsRenderError();
    }).finally(function(){
      if(btn) btn.classList.remove("loading");
      if(skel) skel.style.display = "none";
    });
  }

  /* ── Extrait un string propre depuis n'importe quelle valeur SIRI ── */
  function deepStr(v){
    if(v === null || v === undefined) return "";
    if(typeof v === "string") return v;
    if(typeof v === "number") return String(v);
    // Objet SIRI avec #text (XML → JSON)
    if(typeof v === "object"){
      if(v["#text"]) return String(v["#text"]);
      if(v["value"]) return String(v["value"]);
      if(v["_"]) return String(v["_"]);
      // Tableau → concaténer
      if(Array.isArray(v)) return v.map(deepStr).filter(Boolean).join(" — ");
      // Dernier recours : JSON mais filtrer les "[object Object]"
      var s = JSON.stringify(v);
      return (s && s !== "{}") ? "" : ""; // objet inconnu → on l'ignore
    }
    return "";
  }

  /* ── détermine le type d'une ligne ── */
  function ctsLineType(name, ref){
    var n = String(name).trim().toUpperCase();
    var r = String(ref).toUpperCase();
    if(/TRAM/i.test(r) || /^[A-F]$/.test(n)) return "tram";
    return "bus";
  }

  /* ── détermine la lettre tram ── */
  function tramLetter(name, ref){
    var n = String(name).trim().toUpperCase();
    if(/^[A-F]$/.test(n)) return n;
    var m = ref.match(/TRAM_([A-F])/i);
    if(m) return m[1].toUpperCase();
    return null;
  }

  /* ── rendu principal ── */
  function ctsRender(data){
    var list = document.getElementById("cts-lines-list");
    var skel = document.getElementById("cts-skeleton");
    if(!list) return;
    if(skel) skel.style.display = "none";

    // Nettoyer
    list.querySelectorAll(".cts-line-card,.cts-empty,.cts-status-banner").forEach(function(el){ el.remove(); });

    var alerts = data.alerts || [];

    // ── Bannière statut global ─────────────────────────────────────
    var banner = document.createElement("div");
    banner.className = "cts-status-banner";
    if(alerts.length === 0){
      banner.className += " ok";
      banner.innerHTML =
        '<span class="cts-sb-dot ok"></span>'+
        '<span class="cts-sb-txt">Trafic normal — aucune perturbation détectée</span>'+
        '<span class="cts-sb-time">'+fmtTime(data.ts)+'</span>';
    } else {
      var icons = { disruption:"🚨", works:"🚧", delay:"⏱", event:"📢", info:"ℹ️" };
      var alertsHtml = alerts.map(function(a){
        var ico = icons[a.type] || "ℹ️";
        var lineTag = a.lineRefs.length > 0
          ? ' <span class="cts-sb-linetag">'+escHtml(a.lineRefs.map(function(r){ return tramLetterFromRef(r) || r; }).join(", "))+'</span>'
          : '';
        return '<div class="cts-alert-row '+a.type+'">'+
          '<span class="cts-ar-ico">'+ico+'</span>'+
          lineTag+
          '<span class="cts-ar-txt">'+escHtml(a.text)+'</span>'+
        '</div>';
      }).join("");
      banner.innerHTML =
        '<div class="cts-sb-disrupted-head">'+
          '<span class="cts-sb-dot warn"></span>'+
          '<span class="cts-sb-txt"><strong>'+alerts.length+' message'+(alerts.length>1?"s":"")+'</strong> en cours</span>'+
          '<span class="cts-sb-time">'+fmtTime(data.ts)+'</span>'+
        '</div>'+
        '<div class="cts-alerts-list">'+alertsHtml+'</div>';
    }
    list.appendChild(banner);

    // ── Filtrer et trier les lignes ────────────────────────────────
    var lines = data.lines || [];
    var filtered = lines.filter(function(l){
      var t = ctsLineType(l.name, l.ref);
      if(_ctsFilter === "tram") return t === "tram";
      if(_ctsFilter === "bus")  return t === "bus";
      return true;
    });

    // Trams A→F d'abord, puis bus triés par nom
    filtered.sort(function(a, b){
      var ta = ctsLineType(a.name, a.ref), tb = ctsLineType(b.name, b.ref);
      if(ta !== tb) return ta === "tram" ? -1 : 1;
      if(ta === "tram"){
        var la = tramLetter(a.name, a.ref) || a.name;
        var lb = tramLetter(b.name, b.ref) || b.name;
        return la.localeCompare(lb);
      }
      return String(a.name).localeCompare(String(b.name));
    });

    if(filtered.length === 0){
      var empty = document.createElement("div");
      empty.className = "cts-empty";
      empty.textContent = _ctsFilter === "tram" ? "Aucun tram trouvé." : "Aucun bus trouvé.";
      list.appendChild(empty);
      return;
    }

    var frag = document.createDocumentFragment();
    filtered.forEach(function(line){ frag.appendChild(ctsRenderCard(line)); });
    list.appendChild(frag);
  }

  /* ── carte d'une ligne (statut trafic, plus d'horaires) ── */
  function ctsRenderCard(line){
    var card = document.createElement("div");
    var type = ctsLineType(line.name, line.ref);
    var letter = type === "tram" ? tramLetter(line.name, line.ref) : null;
    var color  = letter ? (TRAM_COLORS[letter] || "#E2001A") : "#6b7280";

    var displayName = line.name;
    if(displayName.length > 20){
      var mx = line.ref.match(/(?:TRAM_|LINE:|LINE::)([A-Z0-9]{1,10})/i);
      if(mx) displayName = mx[1];
    }

    // Statut de la ligne
    var lineAlerts = (line.alerts || []).filter(function(a){ return a.lineRefs.indexOf(line.ref) !== -1; });
    var status, statusClass;
    if(line.disrupted || lineAlerts.length > 0){
      var topAlert = lineAlerts[0] || { type:"disruption", text:"Perturbation en cours" };
      status = topAlert.text;   /* la puce colorée (CSS) porte l'état ; l'ellipse CSS coupe proprement au bord de la carte */
      statusClass = "disrupted";
    } else {
      status = "Trafic normal";
      statusClass = "ok";
    }

    card.className = "cts-line-card " + statusClass;

    var badgeStyle = type === "tram"
      ? "background:linear-gradient(135deg,"+color+","+colorDarken(color,20)+");"
      : "background:linear-gradient(135deg,#374151,#1f2937);";

    card.innerHTML =
      '<div class="cts-badge" style="'+badgeStyle+'">'+
        '<span class="cts-badge-letter">'+escHtml(displayName)+'</span>'+
        '<span class="cts-badge-type">'+(type==="tram"?"🚋":"🚌")+'</span>'+
      '</div>'+
      '<div class="cts-line-info">'+
        '<div class="cts-line-name">'+
          (type==="tram"
            ? '<span class="cts-line-tram-label" style="color:'+color+'">Tram '+escHtml(displayName)+'</span>'
            : '<span class="cts-line-bus-label">Ligne '+escHtml(displayName)+'</span>')+
        '</div>'+
        '<div class="cts-line-status '+statusClass+'"><span class="cts-ls-txt">'+escHtml(status)+'</span></div>'+
      '</div>';

    return card;
  }

  /* ── erreur de chargement : message client propre ── */
  function ctsRenderError(){
    var list = document.getElementById("cts-lines-list");
    var skel = document.getElementById("cts-skeleton");
    if(skel) skel.style.display = "none";
    if(!list) return;
    list.querySelectorAll(".cts-line-card,.cts-empty,.cts-status-banner").forEach(function(el){ el.remove(); });
    var empty = document.createElement("div");
    empty.className = "cts-empty";
    empty.innerHTML =
      '<div class="cts-err-ico">📡</div>'+
      '<div class="cts-err-title">Chargement impossible</div>'+
      '<div class="cts-err-sub">Merci de revenir dans quelques instants.<br>Les données CTS seront disponibles dès le retour du réseau.</div>';
    list.appendChild(empty);
  }

  /* ── formater l'heure de mise à jour ── */
  function fmtTime(ts){
    if(!ts) return "";
    var d = new Date(ts);
    return "Màj "+("0"+d.getHours()).slice(-2)+":"+("0"+d.getMinutes()).slice(-2);
  }

  /* ── lettre tram depuis un LineRef brut ── */
  function tramLetterFromRef(ref){
    var m = String(ref).match(/TRAM_([A-F])/i);
    return m ? m[1].toUpperCase() : null;
  }

  /* ── filtre Tout/Trams/Bus ── */
  window.ctsFilter = function(btn, type){
    _ctsFilter = type;
    document.querySelectorAll(".cts-filter-btn").forEach(function(b){ b.classList.remove("active"); });
    if(btn) btn.classList.add("active");
    if(_ctsData) ctsRender(_ctsData);
    else ctsLoadLines(false);
  };

  /* ── auto-refresh ── */
  function ctsScheduleRefresh(){
    if(_ctsTimer) clearTimeout(_ctsTimer);
    _ctsTimer = setTimeout(function(){
      var sec = document.getElementById("cts-live-sec");
      if(!sec) return;
      // Vérifie si la section accueil est visible
      var homeView = document.getElementById("v-home");
      if(homeView && !homeView.classList.contains("active")) return;
      ctsLoadLines(true);
      ctsScheduleRefresh();
    }, CTS_AUTO_REFRESH);
  }

  /* ── déclenchement quand la vue accueil s'active ── */
  function ctsWatchHomeView(){
    var homeView = document.getElementById("view-home");
    if(!homeView) return;
    var _wasActive = false;
    var obs = new MutationObserver(function(){
      var isActive = homeView.classList.contains("active");
      if(isActive && !_wasActive){
        _wasActive = true;
        ctsLoadLines(false);
        ctsScheduleRefresh();
      } else if(!isActive){
        _wasActive = false;
        if(_ctsTimer){ clearTimeout(_ctsTimer); _ctsTimer = null; }
      }
    });
    obs.observe(homeView, { attributes: true, attributeFilter: ["class"] });
  }

  /* ── helpers ── */
  function escHtml(s){
    return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
  }
  function colorDarken(hex, pct){
    try {
      var n = parseInt(hex.slice(1),16);
      var r = Math.max(0, (n>>16) - pct*2);
      var g = Math.max(0, ((n>>8)&0xff) - pct*2);
      var b = Math.max(0, (n&0xff) - pct*2);
      return "#"+[r,g,b].map(function(v){ return ("0"+v.toString(16)).slice(-2); }).join("");
    } catch(e){ return hex; }
  }

  /* ── ajout CSS alertes + badge disrupted ── */
  (function injectAlertCSS(){
    var style = document.createElement("style");
    style.textContent = [
      ".cts-alerts-row{display:flex;flex-direction:column;gap:6px;margin-bottom:12px;}",
      ".cts-alert-item{background:rgba(245,158,11,.12);border-left:3px solid #f59e0b;border-radius:8px;padding:8px 12px;font-size:.8rem;color:#fbbf24;line-height:1.4;}",
      "body.light .cts-alert-item{background:rgba(245,158,11,.08);color:#92400e;}",
      ".cts-disrupted-badge{display:inline-block;background:#f59e0b;color:#1a1a1a;border-radius:4px;font-size:.65rem;padding:1px 5px;margin-left:4px;vertical-align:middle;}",
      ".cts-badge-letter{display:block;font-size:1.3rem;font-weight:800;line-height:1;color:#fff;}",
      ".cts-line-tram-label{font-weight:700;}",
      ".cts-next-pill:before{content:''}"
    ].join("");
    document.head.appendChild(style);
  })();

  /* ── init ── */
  function ctsInit(){
    ctsWatchHomeView();
    // Si déjà sur la vue accueil au chargement (cas normal : home est la vue par défaut)
    var homeView = document.getElementById("view-home");
    if(homeView && homeView.classList.contains("active")){
      // Petit délai pour laisser le reste de l'app s'initialiser
      setTimeout(function(){ ctsLoadLines(false); ctsScheduleRefresh(); }, 800);
    }
  }

  if(document.readyState === "loading"){
    document.addEventListener("DOMContentLoaded", ctsInit);
  } else {
    setTimeout(ctsInit, 100);
  }

})();
