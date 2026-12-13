
/* ══════════ v118 · SERVICES UTILES STRASBOURG ══════════
   100 % live : data.strasbourg.eu (Opendatasoft v2.1, CORS ouvert) · Open-Meteo · CTS via le Worker EXISTANT (Api.get, inchangé)
   Aucune table SQL, aucun nouveau Worker, aucune donnée stockée en local : chaque ouverture / rafraîchissement = requête réseau. */
(function(){
"use strict";
var ODS="https://data.strasbourg.eu/api/explore/v2.1/catalog/datasets/";
var CENTER={lat:48.58189,lon:7.75104}; // place Kléber
var LIVE_MS=60000;

/* Catalogue des services (configuration uniquement : les données viennent toutes des API au moment de l'affichage) */
var SV=[
 {id:"duree-dattente-aux-mairies-en-temps-reel",t:"Attente en mairie",d:"Le temps d'attente actuel dans chaque mairie de quartier",c:"live",e:"🏛️",cc:"#7c3aed",live:1,m:"wait",u:"mairies",k:"mairie attente file papiers carte identite passeport etat civil guichet"},
 {id:"viabilite-hivernale-etat-de-traitement-du-reseau-routier",t:"Déneigement des routes",d:"L'état de traitement des routes en hiver, circuit par circuit",c:"live",e:"❄️",cc:"#0284c7",live:1,m:"status",u:"circuits",k:"neige deneigement verglas sel route hiver salage"},
 {id:"occupation-parkings-temps-reel",t:"Parkings",d:"Places libres dans les parkings de l'Eurométropole",c:"live",e:"🅿️",cc:"#2563eb",live:1,m:"park",u:"parkings",k:"parking place stationnement voiture garer libre"},
 {id:"_meteo",t:"Météo",d:"En ce moment, heure par heure et sur 7 jours à Strasbourg",c:"live",e:"🌤️",cc:"#f59e0b",live:1,m:"meteo",k:"meteo temps pluie vent temperature soleil"},
 {id:"_air",t:"Qualité de l'air",d:"Indice européen, particules fines et pollens en ce moment",c:"live",e:"🍃",cc:"#0F9D58",live:1,m:"air",k:"air pollution qualite particules pm2.5 pm10 ozone no2 pollen allergie respirer"},
 {id:"sirac_flux_trafic",t:"Trafic routier",d:"Fluidité de la circulation tronçon par tronçon (SIRAC)",c:"live",e:"🚦",cc:"#D97706",live:1,m:"traffic",u:"tronçons",k:"trafic sirac bouchon circulation route embouteillage fluide dense sature voiture"},
 {id:"alertes-de-circulation",t:"Alertes circulation",d:"Travaux, accidents et perturbations sur les routes",c:"live",e:"⚠️",cc:"#D97706",live:1,m:"gen",u:"alertes",one:"Alerte circulation",k:"alerte circulation travaux accident perturbation route fermee deviation"},
 {id:"frequentation-en-temps-reel-des-piscines",t:"Piscines",d:"Fréquentation des piscines en ce moment",c:"live",e:"🏊",cc:"#0284c7",live:1,m:"gen",u:"piscines",one:"Piscine",k:"piscine natation baignade frequentation nager"},
 {id:"frequentation-en-temps-reel-patinoire-iceberg",t:"Patinoire Iceberg",d:"Fréquentation de la patinoire en ce moment",c:"live",e:"⛸️",cc:"#0369a1",live:1,m:"gen",u:"patinoire",one:"Patinoire Iceberg",k:"patinoire iceberg patin glace frequentation"},
 {id:"_cts",t:"Info trafic bus & tram",d:"Perturbations en cours sur le réseau",c:"live",e:"🚋",cc:"#e2001a",live:1,m:"cts",k:"cts tram bus perturbation travaux trafic retard"},
 {id:"velhop_gbfs",t:"Stations Vélhop",d:"Vélos et bornes disponibles, station par station",c:"mob",e:"🚲",cc:"#059669",live:1,m:"gbfs",u:"stations",k:"velhop velo libre service station location"},
 {id:"autopartage_gbfs",t:"Autopartage",d:"Voitures en libre-service disponibles",c:"mob",e:"🚗",cc:"#16a34a",live:1,m:"gbfs",u:"stations",k:"citiz autopartage voiture location partage yea"},
 {id:"prix-des-carburants-en-france-flux-instantane-v2",t:"Stations essence",d:"Prix des carburants en direct en Alsace",c:"mob",e:"⛽",cc:"#1d4ed8",live:1,m:"gen",u:"stations",one:"Station-service",base:"https://data.economie.gouv.fr/api/explore/v2.1/catalog/datasets/",where:'departement in ("Bas-Rhin","Haut-Rhin")',k:"essence carburant gazole diesel sp95 sp98 e10 e85 gpl prix station service"},
 {id:"amg_cycl_bnac",t:"Pistes cyclables",d:"Aménagements cyclables de l'Eurométropole",c:"mob",e:"🚴",cc:"#0F9D58",m:"gen",u:"tronçons",one:"Aménagement cyclable",k:"piste cyclable velo bande voie verte amenagement"},
 {id:"vo_st_stationmnt_vehi",t:"Stationnement en voirie",d:"Zones et emplacements de stationnement",c:"mob",e:"🚙",cc:"#3b82f6",m:"gen",u:"emplacements",k:"stationnement voirie place zone payante livraison"},
 {id:"stationnement-velo",t:"Arceaux vélo",d:"Où garer et attacher son vélo",c:"mob",e:"🔒",cc:"#0d9488",m:"gen",u:"emplacements",k:"arceau velo stationnement garer attacher"},
 {id:"ateliers-d-autoreparation-de-velo",t:"Ateliers vélo",d:"Ateliers d'autoréparation de vélos",c:"mob",e:"🔧",cc:"#0ea5e9",m:"gen",u:"ateliers",k:"atelier reparation velo autoreparation outil"},
 {id:"equipement_sport",t:"Sport en accès libre",d:"City-stades, street workout, terrains et agrès",c:"eq",e:"🏀",cc:"#ea580c",m:"gen",u:"équipements",k:"sport city stade street workout terrain basket foot fitness equipement"},
 {id:"deci_pei",t:"Bornes incendie",d:"Points d'eau des pompiers",c:"eq",e:"🚒",cc:"#dc2626",m:"gen",u:"points d'eau",k:"borne incendie pompier hydrant eau deci pei"},
 {id:"canisite",t:"Canisites",d:"Espaces réservés aux chiens",c:"eq",e:"🐕",cc:"#a16207",m:"gen",u:"canisites",k:"chien canisite crotte animal"},
 {id:"dc_pav_borne_dalim",t:"Biodéchets",d:"Bornes de collecte des déchets alimentaires",c:"eq",e:"🍂",cc:"#65a30d",m:"gen",u:"bornes",k:"dechet alimentaire biodechet compost borne collecte"},
 {id:"point_apport_volontaire",t:"Points de tri",d:"Conteneurs verre, papier et emballages",c:"eq",e:"♻️",cc:"#15803d",m:"gen",u:"points de tri",k:"tri verre papier conteneur recyclage apport volontaire dechet"},
 {id:"vente_a_la_ferme",t:"Vente à la ferme",d:"Producteurs locaux en vente directe",c:"com",e:"🧺",cc:"#d97706",m:"gen",u:"producteurs",k:"ferme producteur local legume fruit circuit court marche"},
 {id:"patrimoine_arbore",t:"Arbres de la ville",d:"Chaque arbre : essence, hauteur, emplacement",c:"env",e:"🌳",cc:"#166534",m:"gen",u:"arbres",k:"arbre essence nature vert patrimoine arbore"},
 {id:"patrimoine_arbore_point_vert",t:"Espaces verts",d:"Les espaces plantés et entretenus par la ville",c:"env",e:"🌿",cc:"#22c55e",m:"gen",u:"espaces",k:"point vert espace vert nature"},
 {id:"vo_gp_anom_espub_pmr",t:"Obstacles PMR signalés",d:"Trottoirs, places et passages signalés gênants pour les personnes à mobilité réduite",c:"soc",e:"♿",cc:"#0369a1",m:"gen",u:"signalements",k:"pmr handicap accessibilite fauteuil anomalie trottoir"},
 {id:"gens_du_voyage",t:"Aires d'accueil",d:"Aires d'accueil des gens du voyage",c:"soc",e:"🚐",cc:"#9333ea",m:"gen",u:"aires",k:"aire accueil gens du voyage caravane"},
 {id:"parcelles_cadastrales",t:"Cadastre",d:"Touchez la carte : parcelle, section, surface",c:"urb",e:"📐",cc:"#44403c",m:"cad",u:"parcelles",k:"cadastre parcelle terrain urbanisme section surface"},
 {id:"limites_de_communes",t:"Communes",d:"Les 33 communes de l'Eurométropole",c:"urb",e:"🗺️",cc:"#57534e",m:"gen",u:"communes",k:"commune limite eurometropole ville"},
 /* ── ajouts v8 : jeux officiels data.strasbourg.eu vérifiés (identifiant confirmé via le catalogue DataGrandEst ↔ data.strasbourg.eu) ── */
 {id:"irve_ems",t:"Bornes de recharge",d:"Bornes pour véhicules électriques et hybrides",c:"mob",e:"⚡",cc:"#16a34a",m:"gen",u:"bornes",one:"Borne de recharge",k:"borne recharge electrique voiture electrique hybride irve charger"},
 {id:"stations_velo",t:"Gonflage vélo",d:"Stations de gonflage et d'outils en libre accès",c:"mob",e:"🛞",cc:"#0d9488",m:"gen",u:"stations",one:"Station de gonflage",k:"gonflage pompe velo outil reparation pneu crevaison"},
 {id:"velo_projete_troncon",t:"Pistes cyclables à venir",d:"Aménagements cyclables programmés",c:"mob",e:"🚧",cc:"#65a30d",m:"gen",u:"tronçons",one:"Aménagement programmé",k:"piste cyclable projet futur amenagement velo programme"},
 {id:"zfe_emprise",t:"Zone à faibles émissions",d:"Le périmètre de la ZFE de l'Eurométropole",c:"mob",e:"🚭",cc:"#7c2d12",m:"gen",u:"zones",one:"ZFE",k:"zfe zone faibles emissions crit air vignette pollution voiture interdiction"},
 {id:"zfe_voie_exception",t:"ZFE : voies autorisées",d:"Les voies exemptées de la ZFE",c:"mob",e:"🛣️",cc:"#9a3412",m:"gen",u:"voies",one:"Voie exemptée",k:"zfe voie exception exemptee autorisee crit air"},
 {id:"lieux_decheteries",t:"Déchèteries",d:"Déchèteries de l'Eurométropole, horaires et adresses",c:"pra",e:"🗑️",cc:"#15803d",m:"gen",u:"déchèteries",one:"Déchèterie",k:"decheterie dechetterie dechet encombrant recyclage horaire"},
 {id:"lieux_toilettes_publiques",t:"Toilettes publiques",d:"Où trouver des toilettes en ville",c:"pra",e:"🚻",cc:"#0284c7",m:"gen",u:"toilettes",one:"Toilettes publiques",k:"toilette wc sanitaire public urgence"},
 {id:"points_eau_2",t:"Points d'eau",d:"Fontaines et bornes d'eau potable",c:"pra",e:"🚰",cc:"#0ea5e9",m:"gen",u:"points d'eau",one:"Point d'eau",k:"fontaine eau potable boire gourde borne fontaine"},
 {id:"straswifi",t:"Wi-Fi gratuit",d:"Bornes StrasWifi dans l'espace public",c:"pra",e:"📶",cc:"#4f46e5",m:"gen",u:"bornes",one:"Borne StrasWifi",k:"wifi internet gratuit straswifi connexion"},
 {id:"bornes_proprete_urbaine",t:"Poubelles de rue",d:"Corbeilles de la propreté urbaine",c:"pra",e:"🚮",cc:"#57534e",m:"gen",u:"corbeilles",one:"Corbeille",k:"poubelle corbeille dechet proprete rue"},
 {id:"marches_ems",t:"Marchés",d:"Marchés de l'Eurométropole : jours et lieux",c:"pra",e:"🥕",cc:"#ea580c",m:"gen",u:"marchés",one:"Marché",k:"marche alimentaire producteur fruit legume jour"},
 {id:"aires_ebat",t:"Aires pour chiens",d:"Aires d'ébat où lâcher son chien",c:"pra",e:"🐶",cc:"#a16207",m:"gen",u:"aires",one:"Aire d'ébat",k:"chien aire ebat liberte canin promenade"},
 {id:"canin_distri_canisac",t:"Canisacs",d:"Distributeurs de sacs pour chiens",c:"pra",e:"🦮",cc:"#92400e",m:"gen",u:"distributeurs",one:"Distributeur",k:"canisac sac chien crotte distributeur"},
 {id:"mediatheques_bibliotheques",t:"Médiathèques",d:"Médiathèques et bibliothèques",c:"cul",e:"📚",cc:"#7c3aed",m:"gen",u:"médiathèques",one:"Médiathèque",k:"mediatheque bibliotheque livre lecture emprunt horaire"},
 {id:"lieux_culture",t:"Lieux culturels · accessibilité",d:"Musées, salles, monuments : fauteuil roulant, malvoyants, malentendants… oui ou non",c:"cul",e:"🎭",cc:"#be185d",m:"gen",u:"lieux",one:"Lieu culturel",k:"culture musee theatre salle concert spectacle"},
 {id:"mediation_numerique_lieux",t:"Aide au numérique",d:"Lieux pour se faire aider sur internet et les démarches",c:"cul",e:"💻",cc:"#2563eb",m:"gen",u:"lieux",one:"Lieu d'aide",k:"numerique aide internet demarche ordinateur accompagnement"},
 {id:"lieux_structures-daccueil-petite-enfance",t:"Petite enfance",d:"Crèches et structures d'accueil",c:"cul",e:"👶",cc:"#db2777",m:"gen",u:"structures",one:"Structure d'accueil",k:"creche petite enfance bebe garde halte garderie"},
 {id:"lieux_parcs",t:"Parcs",d:"Les parcs de Strasbourg",c:"env",e:"🏞️",cc:"#15803d",m:"gen",u:"parcs",one:"Parc",k:"parc jardin promenade nature vert"},
 {id:"lieux_rafraichis",t:"Lieux rafraîchis",d:"Où se mettre au frais en cas de forte chaleur",c:"env",e:"❄️",cc:"#0891b2",m:"gen",u:"lieux",one:"Lieu rafraîchi",k:"canicule chaleur frais climatise rafraichi ete"},
 {id:"lieux_arbres-remarquables",t:"Arbres remarquables",d:"Les arbres exceptionnels de la ville",c:"env",e:"🌲",cc:"#166534",m:"gen",u:"arbres",one:"Arbre remarquable",k:"arbre remarquable exceptionnel patrimoine nature"},
 {id:"dmepn_sicep_programme",t:"Travaux eau & assainissement",d:"Chantiers programmés sur les réseaux",c:"urb",e:"🚧",cc:"#b45309",m:"gen",u:"chantiers",one:"Chantier programmé",k:"travaux chantier eau assainissement reseau programme rue"},
 {id:"_cams",t:"Caméras en direct",d:"Webcams trafic, ville et bords du Rhin · visionnage Premium",c:"cam",e:"📹",cc:"#C8102E",live:1,m:"cam",u:"caméras",k:"camera webcam video direct trafic live autoroute ville rhin"},
 {id:"_apod",t:"Photo du ciel du jour",d:"Une image de l'univers, chaque jour",c:"esp",e:"🌌",cc:"#4f46e5",live:1,m:"apod",k:"nasa apod astronomie photo ciel etoile galaxie espace"},
 {id:"_epic",t:"La Terre vue de l'espace",d:"Les derniers clichés de la Terre entière",c:"esp",e:"🌍",cc:"#0369a1",live:1,m:"epic",k:"nasa epic terre planete satellite dscovr espace"},
 {id:"_park",t:"Se garer dans la rue",d:"Zones rouge, orange et verte : durée maximale, prix, gratuit ou non en ce moment",c:"mob",e:"🅿️",cc:"#0B0B0C",live:1,m:"voirie",k:"stationnement garer se garer voiture zone rouge orange verte tarif prix horodateur fps amende ticket voirie resident visiteur gratuit dimanche"},
 {id:"_spacex",t:"Lancements SpaceX",d:"Fusées, missions et vidéos de lancement",c:"esp",e:"🚀",cc:"#334155",live:1,m:"spacex",k:"spacex fusee lancement falcon starship espace"}
];
var CATS=[], CATN={};

/* ── utilitaires ── */
function agr(n,s,p){ return Math.abs(+n||0)>1?(p||s+"s"):s; }   /* accord français : 0 et 1 au singulier */
function esc(s){ return String(s==null?"":s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];}); }
function norm(s){ return String(s||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,""); }
function fmt(n){ try{ return Number(n).toLocaleString("fr-FR"); }catch(e){ return String(n); } }
function hhmm(d){ d=d||new Date(); return ("0"+d.getHours()).slice(-2)+":"+("0"+d.getMinutes()).slice(-2); }
function $(id){ return document.getElementById(id); }
function svById(id){ for(var i=0;i<SV.length;i++) if(SV[i].id===id) return SV[i]; return null; }
function getJSON(url,ms){
  if(url.indexOf("data.strasbourg.eu")>=0) url+=(url.indexOf("?")>=0?"&":"?")+"timezone=Europe%2FParis"; // marqueur « live » reconnu par sw.js (paramètre ODS officiel)
  var ctl=(typeof AbortController!=="undefined")?new AbortController():null;
  var tm=setTimeout(function(){ try{ ctl&&ctl.abort(); }catch(_){} },ms||12000);
  return fetch(url,{cache:"no-store",headers:{Accept:"application/json"},signal:ctl?ctl.signal:undefined})
    .then(function(r){ clearTimeout(tm); if(!r.ok) throw new Error("HTTP "+r.status); return r.json(); })
    .catch(function(e){ clearTimeout(tm); throw (e&&e.name==="AbortError")?new Error("Délai dépassé, le service ne répond pas"):(e&&/Failed to fetch|NetworkError|Load failed/i.test(e.message||"")?new Error("Connexion impossible au service"):e); });
}
/* Méta du jeu de données (champs + titre + nombre) - re-demandée à chaque session d'ouverture, jamais persistée */
var META={};
function dsBase(id){ var s=svById(id); return (s&&s.base)||ODS; }
function meta(id){
  if(META[id]) return META[id];
  META[id]=getJSON(dsBase(id)+encodeURIComponent(id)).catch(function(e){ delete META[id]; throw e; });
  return META[id];
}
function fieldsOf(m){ return (m&&m.fields)||[]; }
function geoField(m,type){ var f=fieldsOf(m); for(var i=0;i<f.length;i++) if(f[i].type===type) return f[i].name; return null; }
function records(id,opt){
  opt=opt||{};
  return meta(id).then(function(m){
    var gp=geoField(m,"geo_point_2d");
    var sv=svById(id), wh=[sv&&sv.where,opt.where].filter(Boolean).map(function(w){ return "("+w+")"; }).join(" AND ");
    var base=dsBase(id)+encodeURIComponent(id)+"/records?limit="+(opt.limit||100)+(opt.offset?"&offset="+opt.offset:"");
    if(wh) base+="&where="+encodeURIComponent(wh);
    var url=base;
    if(gp && opt.near && id!=="occupation-parkings-temps-reel") url+="&order_by="+encodeURIComponent("distance("+gp+", geom'POINT("+opt.near.lon+" "+opt.near.lat+")')");
    return getJSON(url).catch(function(){ return getJSON(base); }).then(function(r){ return parkJoin(id,m,r); }).then(function(r){ return {m:m,r:r}; });
  });
}
/* Parkings : le jeu temps réel n'a pas de coordonnées → jointure sur idsurfs avec le jeu statique « parkings » (position) */
var _PKGEO=null;
function parkGeoMap(){
  if(_PKGEO) return _PKGEO;
  _PKGEO=getJSON(ODS+"parkings/records?limit=100").then(function(r){ var mp={}; ((r&&r.results)||[]).forEach(function(f){ var p=f&&f.position; if(f&&f.idsurfs!=null&&p&&isFinite(p.lat)&&isFinite(p.lon)) mp[String(f.idsurfs)]={lat:+p.lat,lon:+p.lon}; }); return mp; }).catch(function(){ _PKGEO=null; return {}; });
  return _PKGEO;
}
function parkJoin(id,m,r){
  if(id!=="occupation-parkings-temps-reel"||!r||!r.results) return r;
  return parkGeoMap().then(function(mp){
    r.results.forEach(function(f){ if(f&&!f.geo_point_2d&&f.idsurfs!=null&&mp[String(f.idsurfs)]) f.geo_point_2d=mp[String(f.idsurfs)]; });
    if(m&&m.fields&&!m.fields.some(function(x){ return x.type==="geo_point_2d"; })) m.fields.push({name:"geo_point_2d",type:"geo_point_2d",label:"Position"});
    return r;
  });
}

/* ── heuristiques de lecture (le schéma de chaque jeu est lu dans ses méta, pas codé en dur) ── */
var RX_TITLE=/(^|_)(nom|name|libelle|lib|titre|title|denomination|enseigne|etablissement|raison|station|site|lieu|equipement|mairie|essence|espece|troncon|voie|commune|parking)(_|$)/i;
var RX_ADDR=/adress|adr|rue|voie|localisation|lieu_dit|quartier|commune|ville/i;
var RX_SKIP=/^(id|gid|fid|objectid|ogc_fid|recordid|code_insee|insee|uuid|normalizedalias|alias|slug|friendlyurl|idsurfs|id_surfs|sigid|idsig)$|geo_|geom|shape|^x$|^y$|lat|lon|lng|coord|^url|_url$|lien|photo|image|ordre|^ordre/i;
function fieldLabel(m,name){ var f=fieldsOf(m); for(var i=0;i<f.length;i++) if(f[i].name===name) return f[i].label||name; return name; }
function scal(v){ return v!=null && v!=="" && (typeof v==="string"||typeof v==="number"||typeof v==="boolean"); }
function pickTitle(rec,m){
  var f=fieldsOf(m), i, n;
  for(i=0;i<f.length;i++){ n=f[i].name; if(RX_TITLE.test(n)&&typeof rec[n]==="string"&&rec[n].trim()) return n; }
  for(i=0;i<f.length;i++){ n=f[i].name; if(f[i].type==="text"&&typeof rec[n]==="string"&&rec[n].trim()&&!RX_SKIP.test(n)&&rec[n].length<90) return n; }
  return null;
}
function pickAddr(rec,m,tk){
  var f=fieldsOf(m); for(var i=0;i<f.length;i++){ var n=f[i].name; if(n!==tk&&RX_ADDR.test(n)&&scal(rec[n])) return n; } return null;
}
function geoOf(rec,m){
  var gp=geoField(m,"geo_point_2d"), v=gp?rec[gp]:null;
  if(v&&isFinite(v.lat)&&isFinite(v.lon)) return {lat:+v.lat,lon:+v.lon};
  for(var k in rec){ var o=rec[k]; if(o&&typeof o==="object"&&isFinite(o.lat)&&isFinite(o.lon)) return {lat:+o.lat,lon:+o.lon}; }
  return null;
}
function shapeOf(rec,m){ var gs=geoField(m,"geo_shape"); var v=gs?rec[gs]:null; return (v&&(v.geometry||v.type))?v:null; }
var RX_OPENF=/^(is_?open|isopen|ouvert|ouverture|realtimestatus|real_?time_?status|etat_?descriptif|statut|status|state)$/i;
function stLab(v){ var s=norm(String(v)).trim(); if(v===0||v===false||/^(0|false|closed|close|ferme|fermee|ferm)$/.test(s)) return ["Fermé","bad"]; if(v===1||v===true||/^(1|true|open|opened|ouvert|ouverte)$/.test(s)) return ["Ouvert","ok"]; if(/full|complet|sature/.test(s)) return ["Complet","bad"]; if(/unknown|inconnu|indispo/.test(s)) return ["Indisponible",""]; return [String(v),""]; }
function openField(m){ var f=fieldsOf(m), best=null; for(var i=0;i<f.length;i++){ if(RX_OPENF.test(f[i].name)){ if(/status|statut|etat/i.test(f[i].name)) return f[i].name; best=best||f[i].name; } } return best; }
function numFieldAny(m,rx){ var f=fieldsOf(m); for(var i=0;i<f.length;i++){ var n=f[i].name, t=f[i].type; if((t==="int"||t==="double"||t==="decimal"||t==="number")&&(rx.test(n)||rx.test(norm(f[i].label||"")))) return n; } return null; }
function numField(m,rec,rx){
  var f=fieldsOf(m); for(var i=0;i<f.length;i++){ var n=f[i].name; if(rx.test(n)||rx.test(norm(f[i].label||""))){ var v=rec[n]; if(v!=null&&v!==""&&isFinite(+v)) return n; } } return null;
}
function strField(m,recs,rx){
  var f=fieldsOf(m); for(var i=0;i<f.length;i++){ var n=f[i].name; if(rx.test(n)||rx.test(norm(f[i].label||""))){ for(var j=0;j<recs.length;j++) if(typeof recs[j][n]==="string"&&recs[j][n]) return n; } } return null;
}
function kv(rec,m,skip){
  var out=[], f=fieldsOf(m);
  for(var i=0;i<f.length&&out.length<5;i++){
    var n=f[i].name, v=rec[n];
    if(skip.indexOf(n)>=0||RX_SKIP.test(n)||!scal(v)) continue;
    if(typeof v==="string"&&(v.length>70||/^https?:/.test(v))) continue;
    if(typeof v==="boolean") v=v?"oui":"non";
    if(f[i].type==="datetime"||f[i].type==="date"){ try{ var d=new Date(v); if(!isNaN(d)) v=d.toLocaleString("fr-FR",{day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit"}); }catch(_){} }
    out.push('<i><u>'+esc(f[i].label||n)+'</u> '+esc(v)+'</i>');
  }
  return out.join("");
}
function urlOf(rec){ for(var k in rec){ var v=rec[k]; if(typeof v==="string"&&/^https?:\/\/\S+$/.test(v)&&!/\.json(\?|$)/.test(v)) return v; } return null; }
function lvlWait(min){ return min==null?"":(min<=10?"ok":(min<=25?"warn":"bad")); }
function lvlStatus(s){ s=norm(s); if(/hors intervention|aucune intervention/.test(s)) return ""; if(/non|a traiter|pas |aucun|attente|prevu/.test(s)) return "bad"; if(/en cours|partiel|cours/.test(s)) return "warn"; if(/trait|fait|termin|ok|degag|normal|sale/.test(s)) return "ok"; return ""; }
var COL={ok:"#1fd99a",warn:"#ffb020",bad:"#ff3b4f","":"#ff4d5e"};
function distKm(a,b){ var R=6371,dLa=(b.lat-a.lat)*Math.PI/180,dLo=(b.lon-a.lon)*Math.PI/180,x=Math.sin(dLa/2)*Math.sin(dLa/2)+Math.cos(a.lat*Math.PI/180)*Math.cos(b.lat*Math.PI/180)*Math.sin(dLo/2)*Math.sin(dLo/2); return 2*R*Math.asin(Math.sqrt(x)); }
function dtxt(km){ return km<1?Math.round(km*1000)+" m":(km<10?km.toFixed(1).replace(".",","):Math.round(km))+(km<1?"":" km"); }

/* ── position utilisateur (demandée uniquement sur action « Près de moi ») ── */
var POS=null;
function appPos(){ try{ if(typeof St!=="undefined"&&St&&St.uHasFix&&isFinite(St.uLat)&&isFinite(St.uLng)) return {lat:+St.uLat,lon:+St.uLng,acc:St.uAcc}; }catch(_){} return null; }
function locate(ask){
  return new Promise(function(res){
    var p=appPos(); if(p){ POS=p; return res(POS); }
    if(!ask) return res(POS||null);
    if(typeof window.sgStartGeo==="function"){ try{ window.sgStartGeo(true); }catch(_){} var n=0, iv=setInterval(function(){ var q=appPos(); if(q){ clearInterval(iv); POS=q; res(POS); } else if(++n>30){ clearInterval(iv); res(POS||null); } },400); return; }
    if(!navigator.geolocation) return res(null);
    navigator.geolocation.getCurrentPosition(function(p2){ POS={lat:p2.coords.latitude,lon:p2.coords.longitude,acc:p2.coords.accuracy}; res(POS); },function(){ res(null); },{enableHighAccuracy:true,timeout:9000,maximumAge:30000});
  });
}

/* ══════════ MÉTÉO (Open-Meteo, sans clé) ══════════ */
var WMO={0:["☀️","Ciel dégagé"],1:["🌤️","Peu nuageux"],2:["⛅","Partiellement nuageux"],3:["☁️","Couvert"],45:["🌫️","Brouillard"],48:["🌫️","Brouillard givrant"],51:["🌦️","Bruine"],53:["🌦️","Bruine"],55:["🌧️","Bruine forte"],56:["🌧️","Bruine verglaçante"],57:["🌧️","Bruine verglaçante"],61:["🌧️","Pluie faible"],63:["🌧️","Pluie"],65:["🌧️","Forte pluie"],66:["🌧️","Pluie verglaçante"],67:["🌧️","Pluie verglaçante"],71:["🌨️","Neige faible"],73:["🌨️","Neige"],75:["❄️","Forte neige"],77:["🌨️","Grains de neige"],80:["🌦️","Averses"],81:["🌧️","Averses"],82:["⛈️","Fortes averses"],85:["🌨️","Averses de neige"],86:["❄️","Averses de neige"],95:["⛈️","Orage"],96:["⛈️","Orage grêle"],99:["⛈️","Orage grêle"]};
function wmo(c){ return WMO[c]||["🌡️","—"]; }
function meteo(){
  return getJSON("https://api.open-meteo.com/v1/forecast?latitude="+CENTER.lat+"&longitude="+CENTER.lon+
    "&current=temperature_2m,apparent_temperature,relative_humidity_2m,precipitation,weather_code,wind_speed_10m,wind_direction_10m,wind_gusts_10m,surface_pressure,cloud_cover,is_day,uv_index"+
    "&hourly=temperature_2m,precipitation_probability,weather_code&forecast_hours=24"+
    "&daily=weather_code,sunrise,sunset,uv_index_max,temperature_2m_max,temperature_2m_min,precipitation_probability_max,precipitation_sum&forecast_days=7&timezone=Europe%2FParis");
}
/* qualité de l'air (indice européen) + pollens, mêmes valeurs que le bloc de l'accueil de l'app, en plus détaillé */
function airq(){
  return getJSON("https://air-quality-api.open-meteo.com/v1/air-quality?latitude="+CENTER.lat+"&longitude="+CENTER.lon+
    "&current=european_aqi,pm2_5,pm10,nitrogen_dioxide,ozone,sulphur_dioxide,carbon_monoxide,alder_pollen,birch_pollen,grass_pollen,mugwort_pollen,ragweed_pollen&timezone=Europe%2FParis");
}
function aqiCat(v){ if(v<=20) return ["Très bon","#0F9D58","😊"]; if(v<=40) return ["Bon","#5BA514","🙂"]; if(v<=60) return ["Moyen","#D97706","😐"]; if(v<=80) return ["Dégradé","#EA580C","😷"]; if(v<=100) return ["Mauvais","#C8102E","😨"]; return ["Très mauvais","#7A0A1C","☠️"]; }

/* ══════════ CTS (Worker existant, via l'objet Api de l'app - rien de modifié) ══════════ */
function ctsMessages(){
  if(typeof Api==="undefined"||!Api.get) return Promise.reject(new Error("API CTS indisponible"));
  return Api.get("/siri/2.0/general-message").then(function(d){
    var out=[];
    (function walk(o){
      if(!o||typeof o!=="object") return;
      if(Array.isArray(o)){ o.forEach(walk); return; }
      if(o.InfoMessageIdentifier||o.Content||o.InfoChannelRef){
        var c=o.Content||{}, txt=[], ttl="";
        (function grab(x){ if(!x) return; if(typeof x==="string"){ txt.push(x); return; } if(Array.isArray(x)){ x.forEach(grab); return; } if(typeof x==="object"){ if(x.MessageText) grab(x.MessageText); else if(x.Value) grab(x.Value); else if(x.value) grab(x.value); else for(var k in x) if(!/Ref$|^Lang$|Priority/.test(k)) grab(x[k]); } })(c.Message||c);
        var lines=[]; (function g2(x){ if(!x) return; if(Array.isArray(x)){ x.forEach(g2); return; } if(typeof x==="object"){ if(x.LineRef) lines.push(String(x.LineRef.value||x.LineRef)); for(var k in x) if(typeof x[k]==="object") g2(x[k]); } })(c.ImpactedLineRef||c.Affects||c);
        if(c.ImpactedLineRef){ [].concat(c.ImpactedLineRef).forEach(function(l){ lines.push(String(l&&l.value||l)); }); }
        ttl=txt.shift()||"Information trafic";
        out.push({t:ttl,d:txt.join(" · "),lines:lines.filter(function(v,i,a){return v&&a.indexOf(v)===i;}).slice(0,8),from:o.ValidUntilTime||o.RecordedAtTime||""});
        return;
      }
      for(var k in o) walk(o[k]);
    })(d);
    return out.map(function(m){ m.t=plain(m.t)||"Information trafic"; m.d=plain(m.d); return m; });
  });
}
function plain(h){ return txt(String(h||"").replace(/<\/(p|div|li|br)>/gi," ").replace(/<br\s*\/?>/gi," ")).replace(/\s+/g," ").trim(); }

/* ══════════ GBFS (Vélhop / Citiz) : on lit le jeu ODS, puis on suit les URL GBFS qu'il publie ══════════ */
/* texte localisé GBFS : v2 = chaîne, v3 = [{text,language}] (c'est ce format qui s'affichait « [object Object] ») */
function gl(v){
  if(v==null) return ""; if(typeof v==="string") return v; if(typeof v==="number") return String(v);
  if(Array.isArray(v)){ var f=null; v.forEach(function(x){ if(!f&&x&&typeof x==="object"&&/^fr/i.test(String(x.language||""))) f=x; }); return gl(f||v[0]); }
  if(typeof v==="object"){ if(v.text!=null) return gl(v.text); if(v.fr!=null) return gl(v.fr); if(v.en!=null) return gl(v.en); }
  return "";
}
function gbfsTs(t){ if(t==null||t==="") return null; var n=typeof t==="number"?t*1000:(/^\d+(\.\d+)?$/.test(String(t))?(+t)*1000:Date.parse(String(t))); return isFinite(n)?n:null; }
function gbfsLive(id){
  return records(id,{limit:50}).then(function(x){
    var urls=[]; (x.r.results||[]).forEach(function(rec){ for(var k in rec){ var v=rec[k]; if(typeof v==="string"&&/^https?:\/\/\S+\.json(\?\S*)?$/.test(v)) urls.push(v); } });
    var info=null, stat=null, root=null, vtu=null;
    urls.forEach(function(u){ if(/station_information/.test(u)) info=info||u; else if(/station_status/.test(u)) stat=stat||u; else if(/vehicle_types/.test(u)) vtu=vtu||u; else if(/gbfs(\.json)?(\?|$)/.test(u)) root=root||u; });
    var feeds=(info&&stat)?Promise.resolve({info:info,stat:stat,vt:vtu}):(root?getJSON(root).then(function(g){
      var d=g&&g.data||{}, l=Array.isArray(d.feeds)?d:(d.fr||d.en||d[Object.keys(d)[0]]||{}), fs=l.feeds||[];
      var o={vt:vtu}; fs.forEach(function(f){ if(f.name==="station_information") o.info=f.url; if(f.name==="station_status") o.stat=f.url; if(f.name==="vehicle_types") o.vt=o.vt||f.url; }); return o;
    }):Promise.resolve({}));
    return feeds.then(function(f){
      if(!f.info||!f.stat) return {x:x,st:null};
      return Promise.all([getJSON(f.info),getJSON(f.stat),f.vt?getJSON(f.vt).catch(function(){ return null; }):Promise.resolve(null)]).then(function(a){
        var si=(a[0].data&&a[0].data.stations)||[], ss=(a[1].data&&a[1].data.stations)||[], map={}, vt={};
        ss.forEach(function(s){ map[s.station_id]=s; });
        ((a[2]&&a[2].data&&a[2].data.vehicle_types)||[]).forEach(function(v){ if(v&&v.vehicle_type_id!=null) vt[v.vehicle_type_id]={n:gl(v.name)||[gl(v.make),gl(v.model)].filter(Boolean).join(" "),form:v.form_factor||"",prop:v.propulsion_type||"",seats:v.rider_capacity}; });
        var st=si.map(function(s){ var z=map[s.station_id]||{};
          var bikes=z.num_bikes_available!=null?z.num_bikes_available:(z.num_vehicles_available!=null?z.num_vehicles_available:null);
          var dis=z.num_bikes_disabled!=null?z.num_bikes_disabled:(z.num_vehicles_disabled!=null?z.num_vehicles_disabled:null);
          var types=(z.vehicle_types_available||[]).map(function(t){ var v=vt[t.vehicle_type_id]||{}; return {n:v.n||"",form:v.form||"",prop:v.prop||"",seats:v.seats,count:+t.count}; }).filter(function(t){ return isFinite(t.count); });
          var ru=s.rental_uris||{};
          return {name:gl(s.name),addr:gl(s.address)||gl(s.cross_street),post:s.post_code||"",lat:+s.lat,lon:+s.lon,bikes:bikes,docks:z.num_docks_available,cap:s.capacity,dis:dis,ret:z.is_returning,types:types,tel:s.contact_phone||"",web:(typeof ru.web==="string"?ru.web:""),
            on:z.is_renting!==false&&z.is_installed!==false,ts:gbfsTs(z.last_reported)}; });
        return {x:x,st:st};
      });
    }).catch(function(){ return {x:x,st:null}; });
  });
}

/* ══════════ RÉSUMÉ LIVE POUR CHAQUE CARTE ══════════ */
function summary(s){
  if(s.m==="meteo") return meteo().then(function(w){ var c=w.current||{}, k=wmo(c.weather_code), ic=(c.is_day===0&&c.weather_code<=1)?"🌙":k[0]; return ic+" "+Math.round(c.temperature_2m)+"° · "+k[1]+" · ressenti "+Math.round(c.apparent_temperature)+"°"; });
  if(s.m==="air") return airq().then(function(a){ var c=a.current||{}, v=Math.round(c.european_aqi||0), k=aqiCat(v); return k[2]+" Indice "+v+" · "+k[0]; });
  if(s.m==="apod") return apod().then(function(l){ return l.length?txt(l[0].title):"—"; });
  if(s.m==="epic") return epic().then(function(r){ return r.list.length?r.list.length+" clichés de la Terre aujourd'hui":"—"; });
  if(s.m==="voirie") return pkSummary();
  if(s.m==="spacex") return llGet("upcoming",6).then(function(l){ var x=llNext(l); if(!x) throw new Error("Aucun lancement annoncé"); return (llLive(x)?"En vol · ":"Prochain : ")+llName(x)+" · "+new Date(x.net).toLocaleDateString("fr-FR",{day:"numeric",month:"short"}); });
  if(s.m==="cts") return ctsMessages().then(function(a){ return a.length?("⚠️ "+a.length+" info"+(a.length>1?"s":"")+" trafic"):"✅ Réseau sans perturbation signalée"; });
  if(s.m==="wait") return records(s.id,{limit:100}).then(function(x){
    var rs=x.r.results||[], f=numFieldAny(x.m,/attente|duree|temps|wait|delai|queue/i), of=openField(x.m);
    var v=f?rs.map(function(r){ return r[f]; }).filter(function(n){ return n!=null&&n!==""&&isFinite(+n); }).map(Number):[];
    if(v.length) return "Dès "+Math.round(Math.min.apply(null,v))+" min · "+rs.length+" "+agr(rs.length,"mairie");
    if(of){ var op=rs.filter(function(r){ return stLab(r[of])[1]==="ok"; }).length; return op?op+" ouverte"+(op>1?"s":"")+" sur "+rs.length+" "+agr(rs.length,"mairie"):"Fermées en ce moment · "+rs.length+" "+agr(rs.length,"mairie"); }
    return rs.length+" "+agr(rs.length,"mairie");
  });
  if(s.m==="status") return records(s.id,{limit:100}).then(function(x){
    var rs=x.r.results||[], f=strField(x.m,rs,/etat|statut|traitement|status|situation/), n=x.r.total_count||rs.length;
    if(!f) return n+" "+agr(n,"circuit");
    var c={ok:0,warn:0,bad:0}; rs.forEach(function(r){ var l=lvlStatus(r[f]); if(l) c[l]++; });
    if(!c.warn&&!c.bad) return n+" circuits · aucune intervention en cours";
    return [c.warn?c.warn+" en cours":"",c.bad?c.bad+" à traiter":"",c.ok?c.ok+(c.ok>1?" traités":" traité"):""].filter(Boolean).join(" · ");
  });
  if(s.m==="traffic") return records(s.id,{limit:100,near:CENTER}).then(function(x){ var c={bad:0,warn:0,ok:0,"":0}; (x.r.results||[]).forEach(function(r){ c[siracLv(r)]++; });
    var n=x.r.total_count||0; if(!(x.r.results||[]).length) return fmt(n)+" tronçons"; var t=[c.bad?c.bad+" saturé"+(c.bad>1?"s":""):"",c.warn?c.warn+" dense"+(c.warn>1?"s":""):"",c.ok?c.ok+" fluide"+(c.ok>1?"s":""):""].filter(Boolean).join(" · ");
    return t?t+" près du centre":"Tronçons sans mesure en ce moment"; });
  if(s.m==="cam") return Promise.resolve(camList().length).then(function(n){ return n?fmt(n)+" caméras en direct · Premium":"Caméras momentanément indisponibles"; });
  if(s.m==="park") return records(s.id,{limit:100}).then(function(x){
    var rs=x.r.results||[], f=numField(x.m,rs[0]||{},/libre|free|dispo/);
    if(!f){ var k0=x.r.total_count||rs.length; return fmt(k0)+" "+agr(k0,"parking"); }
    var t=0; rs.forEach(function(r){ var v=+r[f]; if(isFinite(v)&&v>0) t+=v; });
    return fmt(t)+" "+agr(t,"place libre","places libres")+" · "+rs.length+" "+agr(rs.length,"parking");
  });
  if(s.m==="gbfs") return gbfsLive(s.id).then(function(g){
    if(g.st&&g.st.length){ var b=0; g.st.forEach(function(z){ if(z.bikes>0) b+=z.bikes; }); return fmt(b)+" dispo · "+g.st.length+" "+agr(g.st.length,"station"); }
    return fmt(g.x.r.total_count||0)+" "+(s.u||"éléments");
  });
  return meta(s.id).then(function(m){ var n=m.metas&&m.metas.default&&m.metas.default.records_count; return n!=null?fmt(n)+" "+(s.u||"éléments"):"Voir sur la carte"; });
}

/* ══════════ TRAFIC SIRAC : même lecture que la carte de l'app ══════════ */
/* trafic SIRAC : on classe d'abord sur le TAUX D'OCCUPATION mesuré par les boucles (norme française :
   < 15 % fluide · 15 à 30 % dense · ≥ 30 % saturé), puis sur un libellé d'état, puis sur la vitesse ; sinon « pas de mesure » */
function siracTx(f){ var ks=["taux_lisse","taux","taux_occupation","to"]; for(var i=0;i<ks.length;i++){ var v=f[ks[i]]; if(v!=null&&v!==""&&isFinite(+v)) return Math.max(0,Math.min(100,+v)); }
  for(var k in f){ if(/^taux|occup/i.test(k)){ var w=parseFloat(f[k]); if(isFinite(w)) return Math.max(0,Math.min(100,w)); } } return null; }
function siracLv(f){
  var tx=siracTx(f); if(tx!=null) return tx>=30?"bad":tx>=15?"warn":"ok";
  var t=""; for(var k in f){ if(/status|etat|trafic|fluid|qualif|niveau|condition|gene/i.test(k)&&f[k]!=null&&typeof f[k]!=="object") t+=" "+String(f[k]).toLowerCase(); }
  if(/impossible|congest|satur|bloq|bouchon|embouteill|jam/.test(t)) return "bad";
  if(/heavy|dense|charg|ralenti|slow|reduc|moyen|orange/.test(t)) return "warn";
  if(/fluid|free|normal|vert|green/.test(t)) return "ok";
  for(var k2 in f){ if(/speed|vitesse/i.test(k2)){ var sp=parseFloat(f[k2]); if(isFinite(sp)) return sp<15?"bad":sp<35?"warn":"ok"; } }
  return "";
}
/* ══════════ CAMÉRAS : catalogue de l'app (window.SGCAMS), aucune requête ══════════ */
function camList(){ var a=[]; try{ if(Array.isArray(window.SGCAMS)) a=window.SGCAMS.filter(function(c){ return isFinite(+c.lat)&&isFinite(+c.lng); }); }catch(_){} return a; }
function camPrem(){ try{ return !(window.sgPremActive)||!!window.sgPremActive(); }catch(_){ return false; } }

/* ══════════ ESPACE : NASA APOD (API WordPress) · NASA EPIC · SpaceX ══════════ */
function noMap(s){ return /^(meteo|air|cts|apod|epic|spacex|voirie)$/.test(s.m); }
function txt(html){ try{ var d=new DOMParser().parseFromString("<div>"+String(html||"")+"</div>","text/html"); return (d.body.textContent||"").replace(/\s+/g," ").trim(); }catch(e){ return String(html||"").replace(/<[^>]*>/g,""); } }
function utc(s){ var d=new Date(String(s).replace(" ","T")+"Z"); return isNaN(d)?s:d.toLocaleString("fr-FR",{day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit"}); }
var SPX="https://api.spacexdata.com/v5/launches/";
function apod(){ return getJSON("https://science.nasa.gov/wp-json/wp/v2/apod-basic").then(function(r){ var l=Array.isArray(r)?r.slice():[]; l.sort(function(x,y){ return String(y.date).localeCompare(String(x.date)); }); return l; }); }
/* EPIC : API officielle sans clé (epic.gsfc.nasa.gov), repli sur api.nasa.gov (DEMO_KEY, quota réduit) */
function epic(){
  return getJSON("https://epic.gsfc.nasa.gov/api/natural").then(function(l){ return {list:l,img:"https://epic.gsfc.nasa.gov/archive/natural/",key:""}; })
    .catch(function(){ return getJSON("https://api.nasa.gov/EPIC/api/natural/images?api_key=DEMO_KEY").then(function(l){ return {list:l,img:"https://api.nasa.gov/EPIC/archive/natural/",key:"?api_key=DEMO_KEY"}; }); })
    .then(function(r){ r.list=(r.list||[]).slice().sort(function(x,y){ return String(x.date).localeCompare(String(y.date)); }); return r; });
}
function epicUrl(r,it,kind){ var d=String(it.date).slice(0,10).split("-"); return r.img+d[0]+"/"+d[1]+"/"+d[2]+"/"+(kind||"jpg")+"/"+it.image+(kind==="thumbs"||!kind||kind==="jpg"?".jpg":".png")+r.key; }
function detApod(){
  return apod().then(function(l){
    if(!l.length) throw new Error("Aucune image publiée");
    var dl=$("sgu-dl");
    function show(i){
      var it=l[i], img=it.hdurl||"", video=it.media_type&&it.media_type!=="image";
      var media=video&&/^https:\/\/(www\.youtube(-nocookie)?\.com|player\.vimeo\.com)\//.test(it.url||"")?'<iframe src="'+esc(it.url)+'" allowfullscreen loading="lazy" title="'+esc(txt(it.title))+'"></iframe>':
        (img?'<img src="'+esc(img)+'" alt="'+esc(txt(it.alt||it.title))+'" decoding="async"/>':'');
      var ex=txt(it.explanation).replace(/^Explanation:\s*/i,"").replace(/\s*Tomorrow's picture:.*$/i,"");
      dl.innerHTML='<figure class="sgu-media" style="margin:0">'+media+'<figcaption><b>'+esc(txt(it.title))+'</b>'+esc(new Date(it.date+"T12:00:00").toLocaleDateString("fr-FR",{weekday:"long",day:"numeric",month:"long",year:"numeric"}))+(txt(it.credit)?' · © '+esc(txt(it.credit)):'')+'</figcaption></figure>'+
        '<p class="sgu-txt">'+esc(ex)+'<small>Texte en anglais.</small></p>'+
        '<div class="sgu-acts">'+(it.permalink?'<a href="'+esc(it.permalink)+'" target="_blank" rel="noopener">Voir sur NASA Science</a>':'')+(img?'<a href="'+esc(img)+'" target="_blank" rel="noopener">Image HD</a>':'')+'</div>'+
        (l.length>1?'<div class="sgu-sec">Jours précédents</div><div class="sgu-strip">'+l.slice(0,14).map(function(x,k){ return '<button type="button" data-k="'+k+'" class="'+(k===i?"on":"")+'">'+(x.hdurl?'<img src="'+esc(x.hdurl)+'" alt="" loading="lazy"/>':'<img alt=""/>')+esc(new Date(x.date+"T12:00:00").toLocaleDateString("fr-FR",{day:"numeric",month:"short"}))+'</button>'; }).join("")+'</div>':'');
      var sp=dl.querySelector(".sgu-strip"); if(sp) sp.onclick=function(e){ var b=e.target.closest("[data-k]"); if(b){ show(+b.getAttribute("data-k")); $("sgu-db").scrollTo({top:0,behavior:"smooth"}); } };
    }
    show(0);
    setMeta([]);
  });
}
var EPT=null;
function detEpic(){
  clearInterval(EPT);
  return epic().then(function(r){
    var l=r.list; if(!l.length) throw new Error("Aucune image disponible");
    var dl=$("sgu-dl"), cur=l.length-1, playing=true;
    function dist(p){ return p?Math.round(Math.sqrt(p.x*p.x+p.y*p.y+p.z*p.z)):null; }
    function info(it){ var c=it.centroid_coordinates||{}, dk=dist(it.dscovr_j2000_position);
      return '<b>'+esc(utc(it.date))+' UTC</b>Centre de l\'image : '+(isFinite(c.lat)?c.lat.toFixed(1)+"°, "+c.lon.toFixed(1)+"°":"—")+(dk?' · satellite à '+fmt(dk)+' km':''); }
    dl.innerHTML='<figure class="sgu-media sgu-earth" style="margin:0"><img id="sgu-ep" src="'+esc(epicUrl(r,l[cur]))+'" alt="La Terre photographiée par EPIC"/><button type="button" class="sgu-play" id="sgu-pl">❚❚ Pause</button><figcaption id="sgu-epc">'+info(l[cur])+'</figcaption></figure>'+
      '<p class="sgu-txt">'+esc(l[cur].caption||"")+'<small>Photographies de la Terre entière prises depuis le point de Lagrange L1, à environ 1,5 million de km. La rotation s\'anime avec les clichés de la journée.</small></p>'+
      '<div class="sgu-sec">'+l.length+' clichés du '+esc(String(l[cur].date).slice(0,10).split("-").reverse().join("/"))+'</div><div class="sgu-strip">'+l.map(function(it,k){ return '<button type="button" data-k="'+k+'" class="'+(k===cur?"on":"")+'"><img src="'+esc(epicUrl(r,it,"thumbs"))+'" alt="" loading="lazy"/>'+esc(utc(it.date).slice(-5))+'</button>'; }).join("")+'</div>';
    l.forEach(function(it){ var im=new Image(); im.src=epicUrl(r,it); }); // préchargement pour une animation fluide
    function go(k){ cur=k; var im=$("sgu-ep"); if(!im) return; im.src=epicUrl(r,l[k]); $("sgu-epc").innerHTML=info(l[k]);
      var bs=dl.querySelectorAll(".sgu-strip button"); for(var i=0;i<bs.length;i++) bs[i].classList.toggle("on",i===k); }
    function tick(){ if(!ui.det||ui.det.s.m!=="epic"){ clearInterval(EPT); return; } if(playing&&!document.hidden) go((cur+1)%l.length); }
    EPT=setInterval(tick,900);
    $("sgu-pl").onclick=function(){ playing=!playing; this.textContent=playing?"❚❚ Pause":"▶ Lecture"; };
    dl.querySelector(".sgu-strip").onclick=function(e){ var b=e.target.closest("[data-k]"); if(b){ playing=false; $("sgu-pl").textContent="▶ Lecture"; go(+b.getAttribute("data-k")); } };
    setMeta([[l.length+" clichés aujourd'hui","ok"]]);
  });
}
/* v11 · SpaceX : l'ancienne API (api.spacexdata.com) n'est plus maintenue et ne répond plus → Launch Library 2 (données réelles, à jour en continu).
   Mise en cache 10 min sur l'appareil (quota du service gratuit) ; en cas de coupure, on réaffiche la dernière réponse reçue. */
var LL="https://ll.thespacedevs.com/2.3.0/launches/";
function llGet(kind,n){ var k="sg_ll_"+kind, c=null; try{ c=JSON.parse(localStorage.getItem(k)||"null"); }catch(_){}
  if(c&&c.d&&Date.now()-c.t<600000) return Promise.resolve(c.d);
  return getJSON(LL+kind+"/?lsp__name=SpaceX&limit="+n+"&mode=normal",15000).then(function(r){ var d=(r&&r.results)||[];
    try{ localStorage.setItem(k,JSON.stringify({t:Date.now(),d:d})); }catch(_){} return d; })
    .catch(function(e){ if(c&&c.d) return c.d; throw e; }); }
function llLive(x){ var a=x&&x.status&&(x.status.abbrev||x.status.name)||""; return /flight|vol/i.test(a); }
function llNext(l){ var now=Date.now(); for(var i=0;i<(l||[]).length;i++){ var x=l[i]; if(llLive(x)||new Date(x.net).getTime()>now-3600000) return x; } return null; }
function llName(x){ var n=String(x.name||""); var p=n.split(" | "); return p.length>1?p.slice(1).join(" | "):n; }
/* v12 · SpaceX : statut, lieux et types en français + traduction automatique des descriptions */
var LLST={"Success":["Réussi","ok"],"Failure":["Échec","bad"],"Partial Failure":["Échec partiel","bad"],"Go":["Feu vert","go"],"TBD":["Date à confirmer",""],"TBC":["À confirmer",""],"Hold":["Compte à rebours suspendu",""],"In Flight":["En vol","live"]};
function llSt(x){ var a=(x.status&&(x.status.abbrev||x.status.name))||""; return LLST[a]||(/flight/i.test(a)?LLST["In Flight"]:["",""]); }
var LLTY={"Communications":"Télécommunications","Earth Science":"Observation de la Terre","Government/Top Secret":"Mission gouvernementale","Human Exploration":"Vol habité","Planetary Science":"Exploration planétaire","Astrophysics":"Astrophysique","Heliophysics":"Étude du Soleil","Navigation":"Navigation par satellite","Resupply":"Ravitaillement de la station spatiale","Test Flight":"Vol d'essai","Tourism":"Tourisme spatial","Technology":"Démonstration technologique","Dedicated Rideshare":"Vol partagé","Robotic Exploration":"Exploration robotisée","Space Science":"Science spatiale"};
var LLOR={"Low Earth Orbit":"Orbite basse","Geostationary Transfer Orbit":"Orbite de transfert géostationnaire","Geostationary Orbit":"Orbite géostationnaire","Sun-Synchronous Orbit":"Orbite héliosynchrone","Polar Orbit":"Orbite polaire","Medium Earth Orbit":"Orbite moyenne","Suborbital":"Vol suborbital","Lunar Orbit":"Orbite lunaire","Heliocentric N/A":"Orbite autour du Soleil","Elliptical Orbit":"Orbite elliptique"};
function llPlace(s){ return String(s||"").replace(/,\s*USA$/,", États-Unis").replace(/\bUSA\b/,"États-Unis"); }
function trFr(key,text){ text=String(text||"").trim(); if(!text) return Promise.resolve("");
  var k="sg_tr_"+key; try{ var c=localStorage.getItem(k); if(c) return Promise.resolve(c); }catch(_){}
  var parts=[], cur=""; text.split(/(?<=[.!?])\s+/).forEach(function(s){ if((cur+" "+s).length>440&&cur){ parts.push(cur); cur=s; } else cur=cur?cur+" "+s:s; }); if(cur) parts.push(cur);
  return Promise.all(parts.map(function(q){ return getJSON("https://api.mymemory.translated.net/get?langpair=en%7Cfr&q="+encodeURIComponent(q),12000).then(function(j){
      var r=j&&j.responseData&&j.responseData.translatedText; if(!r||+j.responseStatus!==200||/MYMEMORY WARNING|QUERY LENGTH/i.test(r)) throw new Error("trad"); return r; }); }))
    .then(function(a){ var s=a.join(" "); try{ localStorage.setItem(k,s); }catch(_){} return s; }); }
function llImg(x,big){ var i=x.image||{}; return (big?(i.image_url||i.thumbnail_url):(i.thumbnail_url||i.image_url))||""; }
function llRocket(x){ return x.rocket&&x.rocket.configuration&&x.rocket.configuration.full_name||""; }
function llPad(x){ return x.pad?llPlace((x.pad.location&&x.pad.location.name)||x.pad.name):""; }
function llWhen(x){ var d=new Date(x.net); if(isNaN(d)) return ""; var s=d.toLocaleString("fr-FR",{weekday:"long",day:"numeric",month:"long",hour:"2-digit",minute:"2-digit"}); return s.charAt(0).toUpperCase()+s.slice(1); }
function llDate(x){ var d=new Date(x.net); return isNaN(d)?"":d.toLocaleDateString("fr-FR",{day:"numeric",month:"short",year:"numeric"}); }
var SPXT=null;
function spxTick(){ var els=document.querySelectorAll("#sgu [data-net]"); if(!els.length){ clearInterval(SPXT); SPXT=null; return; }
  function z(n){ return (n<10?"0":"")+n; }
  for(var i=0;i<els.length;i++){ var e=els[i], d=new Date(e.getAttribute("data-net")).getTime()-Date.now(), sg=d>=0?"T-":"T+", s=Math.floor(Math.abs(d)/1000);
    var j=Math.floor(s/86400), h=Math.floor(s%86400/3600), m=Math.floor(s%3600/60), sec=s%60;
    e.innerHTML='<b class="spx-sg">'+sg+'</b>'+(j?'<span><b>'+j+'</b><i>j</i></span>':'')+'<span><b>'+z(h)+'</b><i>h</i></span><span><b>'+z(m)+'</b><i>min</i></span><span><b>'+z(sec)+'</b><i>s</i></span>'; } }
function spxHero(x){ var st=llSt(x), live=llLive(x), v=(x.vid_urls||[])[0], ms=x.mission||{}, img=llImg(x,true);
  return '<section class="spx-hero'+(live?" is-live":"")+'"'+(img?' style="--img:url(\''+esc(img)+'\')"':'')+'><div class="spx-shade"></div>'+
    '<div class="spx-top"><span class="spx-badge'+(live?" live":"")+'">'+(live?'<i></i>En vol maintenant':'Prochain décollage')+'</span>'+(st[0]&&!live?'<span class="spx-chip '+st[1]+'">'+st[0]+'</span>':'')+'</div>'+
    '<div class="spx-body"><small>'+esc(llRocket(x))+'</small><h2>'+esc(llName(x))+'</h2>'+
    '<div class="spx-cd" data-net="'+esc(x.net)+'"></div>'+
    '<div class="spx-facts"><span>'+esc(llWhen(x))+'</span><span>'+esc(llPad(x))+'</span>'+(ms.type?'<span>'+esc(LLTY[ms.type]||ms.type)+'</span>':'')+(ms.orbit&&ms.orbit.name?'<span>'+esc(LLOR[ms.orbit.name]||ms.orbit.name)+'</span>':'')+'</div>'+
    (v&&v.url?'<a class="spx-watch" href="'+esc(v.url)+'" target="_blank" rel="noopener">▶ '+(live?"Regarder en direct":"Voir la diffusion")+'</a>':'')+'</div></section>'+
    (ms.description?'<div class="spx-about"><h3>La mission</h3><p class="spx-desc clamp" data-tr="'+esc(x.id)+'">'+esc(ms.description)+'</p><button type="button" class="spx-more" onclick="var p=this.previousElementSibling;p.classList.toggle(\'clamp\');this.textContent=p.classList.contains(\'clamp\')?\'Lire la suite\':\'Réduire\'">Lire la suite</button></div>':''); }
function spxCard(x){ var st=llSt(x), img=llImg(x,false);
  return '<article class="spx-card"><div class="spx-ci"'+(img?' style="background-image:url(\''+esc(img)+'\')"':'')+'>'+(st[0]?'<span class="spx-chip '+st[1]+'">'+st[0]+'</span>':'')+'</div>'+
    '<div class="spx-cb"><small>'+esc(llRocket(x))+'</small><b>'+esc(llName(x))+'</b><span>'+esc(llWhen(x))+'</span><div class="spx-cd sm" data-net="'+esc(x.net)+'"></div></div></article>'; }
function spxRow(x){ var st=llSt(x), img=llImg(x,false);
  return '<div class="spx-row"><span class="spx-ri"'+(img?' style="background-image:url(\''+esc(img)+'\')"':'')+'></span><div><b>'+esc(llName(x))+'</b><small>'+esc(llRocket(x))+' · '+esc(llDate(x))+'</small></div>'+(st[0]?'<span class="spx-chip '+st[1]+'">'+st[0]+'</span>':'')+'</div>'; }
function detSpacex(){
  return Promise.all([llGet("upcoming",8).catch(function(){ return []; }),llGet("previous",8)]).then(function(a){
    var U=a[0]||[], P=a[1]||[], dl=$("sgu-dl"), now=Date.now();
    var live=U.filter(llLive), next=U.filter(function(x){ return !llLive(x)&&new Date(x.net).getTime()>now; });
    var hero=live[0]||next[0]||null, rest=next.filter(function(x){ return x!==hero; });
    if(!hero&&!P.length) throw new Error("Aucun lancement disponible pour le moment");
    var Pf=P.filter(function(x){ return !llLive(x); }), ok=Pf.filter(function(x){ return llSt(x)[1]==="ok"; }).length, last=Pf[0]?Math.max(0,Math.floor((now-new Date(Pf[0].net).getTime())/86400000)):null;
    dl.innerHTML='<div class="spx">'+(hero?spxHero(hero):"")+
      (P.length?'<div class="spx-stats"><div><b>'+ok+'<i>/'+Pf.length+'</i></b><span>derniers vols réussis</span></div><div><b>'+(next.length+live.length)+'</b><span>lancements annoncés</span></div><div><b>'+(last==null?"—":last===0?"Auj.":last+" j")+'</b><span>depuis le dernier vol</span></div></div>':'')+
      (rest.length?'<h3 class="spx-h">Prochains lancements</h3><div class="spx-rail">'+rest.slice(0,6).map(spxCard).join("")+'</div>':'')+
      (P.length?'<h3 class="spx-h">Derniers lancements</h3><div class="spx-list">'+P.slice(0,6).map(spxRow).join("")+'</div>':'')+'</div>';
    spxTick(); clearInterval(SPXT); SPXT=setInterval(spxTick,1000);
    var d=dl.querySelector(".spx-desc[data-tr]");
    if(d){ var en=d.textContent; d.classList.add("tr-wait");
      trFr("ll_"+d.getAttribute("data-tr"),en).then(function(fr){ if(fr) d.textContent=fr; d.classList.remove("tr-wait"); })
        .catch(function(){ d.classList.remove("tr-wait"); d.insertAdjacentHTML("beforeend",'<small>Traduction momentanément indisponible : texte original en anglais.</small>'); }); }
    setMeta([]);
  });
}

/* ══════════ INTERFACE ══════════ */
var ui={open:false,det:null,item:null,timer:null,detTimer:null,cyc:0,map:null,layer:null,imap:null,suppress:false,hist:false,pg:null,as:false,bell:false,fil:"all",follow:false};
var IC={
 x:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><line x1="6" y1="6" x2="18" y2="18"/><line x1="18" y1="6" x2="6" y2="18"/></svg>',
 back:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>',
 search:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.2" y2="16.2"/></svg>',
 pin:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s7-6.2 7-12a7 7 0 1 0-14 0c0 5.8 7 12 7 12z"/><circle cx="12" cy="10" r="2.6"/></svg>',
 chev:'<svg class="ch" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>',
 ref:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-2.64-6.36"/><polyline points="21 3 21 9 15 9"/></svg>',
 me:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M21 3 3 10.5l7.5 2.8L13.3 21z"/></svg>',
 share:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7"/><polyline points="16 6 12 2 8 6"/><line x1="12" y1="2" x2="12" y2="15"/></svg>',
 nav:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2 4.5 20.3l.7.7L12 18l6.8 3 .7-.7z"/></svg>',
 prev:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>',
 next:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>',
 bell:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/></svg>',
 star:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linejoin="round"><path d="M12 2.8l2.8 5.8 6.3.9-4.6 4.4 1.1 6.3L12 17.2l-5.6 3 1.1-6.3L2.9 9.5l6.3-.9z"/></svg>',
 starf:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.8l2.8 5.8 6.3.9-4.6 4.4 1.1 6.3L12 17.2l-5.6 3 1.1-6.3L2.9 9.5l6.3-.9z"/></svg>',
 list:'<svg viewBox="0 0 24 24" fill="currentColor"><rect x="3" y="4" width="18" height="3.2" rx="1.6"/><rect x="3" y="10.4" width="18" height="3.2" rx="1.6"/><rect x="3" y="16.8" width="18" height="3.2" rx="1.6"/></svg>',
 map:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linejoin="round"><path d="M9 4 3 6.5v13.5L9 17.5l6 2.5 6-2.5V4l-6 2.5z"/><path d="M9 4v13.5M15 6.5V20"/></svg>',
 gear:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3.2"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
 phone:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1z"/></svg>',
 copy:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/></svg>',
 stop:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="2.8" width="12" height="9.4" rx="2.4"/><path d="M12 12.2V21"/><path d="M8.6 21h6.8"/><path d="M9.2 7.5h5.6"/></svg>',
 gauge:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M4.2 17a8.6 8.6 0 1 1 15.6 0"/><path d="M12 13.2l3.8-4"/><circle cx="12" cy="13.6" r="1.4" fill="currentColor" stroke="none"/></svg>',
 user:'<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="7.8" r="4.3"/><path d="M3.7 20.3c.9-4.1 4.3-6.5 8.3-6.5s7.4 2.4 8.3 6.5c.1.6-.3 1.2-1 1.2H4.7c-.7 0-1.1-.6-1-1.2z"/></svg>',
 home:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 10.6 12 3.8l8.5 6.8V20a1 1 0 0 1-1 1h-5v-6.2h-5V21h-5a1 1 0 0 1-1-1z"/></svg>',
 flt:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"><line x1="4" y1="7" x2="20" y2="7"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="17" x2="20" y2="17"/><circle cx="9" cy="7" r="2.2" fill="currentColor"/><circle cx="15" cy="12" r="2.2" fill="currentColor"/><circle cx="7" cy="17" r="2.2" fill="currentColor"/></svg>'
};
IC.n112='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v2M4.9 6.4l1.4 1.4M19.1 6.4l-1.4 1.4"/><path d="M6 17v-4a6 6 0 0 1 12 0v4"/><path d="M4 17h16v3H4z"/></svg>';
IC.n15='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/></svg>';
IC.n17='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l8 3v6c0 4.5-3.2 8-8 9-4.8-1-8-4.5-8-9V6z"/></svg>';
IC.n18='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3c1 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 .3 1.2 1 2 2 2 0-3-1-5 1-8z"/></svg>';
IC.n114='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H8l-5 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>';
IC.n115='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/></svg>';
IC.n3237='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.5 20.5a5 5 0 0 1-7-7l9-9a5 5 0 0 1 7 7z"/><path d="M8.5 8.5l7 7"/></svg>';

var CHEV='<svg class="h-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 6 15 12 9 18"/></svg>';
var SHORT={"_park":"Se garer","lieux_toilettes_publiques":"Toilettes","irve_ems":"Recharge","points_eau_2":"Points d'eau","lieux_decheteries":"Déchèteries","straswifi":"Wi-Fi","marches_ems":"Marchés","mediatheques_bibliotheques":"Médiathèques","lieux_rafraichis":"Au frais","lieux_parcs":"Parcs","aires_ebat":"Chiens","point_apport_volontaire":"Tri","zfe_emprise":"ZFE","prix-des-carburants-en-france-flux-instantane-v2":"Essence","sirac_flux_trafic":"Bouchons","patrimoine_arbore":"Arbres","_cams":"Caméras","_air":"Air","duree-dattente-aux-mairies-en-temps-reel":"Mairies","occupation-parkings-temps-reel":"Parkings","velhop_gbfs":"Vélhop","deci_pei":"Bornes incendie","equipement_sport":"Sport","parcelles_cadastrales":"Cadastre","viabilite-hivernale-etat-de-traitement-du-reseau-routier":"Routes","_meteo":"Météo","_cts":"Tram & bus","autopartage_gbfs":"Autopartage","_apod":"Photo du jour","_epic":"La Terre","_spacex":"SpaceX","_air":"Air","_cams":"Caméras","sirac_flux_trafic":"Bouchons","alertes-de-circulation":"Alertes","prix-des-carburants-en-france-flux-instantane-v2":"Essence","frequentation-en-temps-reel-des-piscines":"Piscines","amg_cycl_bnac":"Pistes vélo","point_apport_volontaire":"Tri","patrimoine_arbore":"Arbres"};
var HSEC=[["live","En direct maintenant"],["mob","Mobilité"],["pra","Vie pratique"],["cam","Caméras en direct"],["cul","Culture & famille"],["eq","Équipements de quartier"],["env","Nature en ville"],["com","Commerces & producteurs"],["soc","Accessibilité & social"],["urb","Urbanisme"],["esp","Espace"]];
var SDESC={live:"Tram & bus, parkings, mairies, météo… en temps réel",mob:"Vélos, carburant, recharge, ZFE, stationnement",pra:"Toilettes, eau, wi-fi, déchèteries, marchés…",cam:"Images en direct de la ville",cul:"Médiathèques, lieux culturels, petite enfance",eq:"Tri, sport, équipements près de chez vous",env:"Parcs, lieux au frais, arbres",com:"Commerces et producteurs locaux",soc:"Accessibilité et aide sociale",urb:"Cadastre, travaux et aménagement",esp:"Photos du ciel, la Terre vue de l'espace, lancements"};
/* v8 · ordre logique : le plus utile au quotidien d'abord, le plus technique (cadastre, bornes incendie, arbres…) à la fin */
var PRIO=["_cts","_park","occupation-parkings-temps-reel","duree-dattente-aux-mairies-en-temps-reel","_meteo","_air","sirac_flux_trafic","alertes-de-circulation","frequentation-en-temps-reel-des-piscines","frequentation-en-temps-reel-patinoire-iceberg","viabilite-hivernale-etat-de-traitement-du-reseau-routier",
 "velhop_gbfs","autopartage_gbfs","prix-des-carburants-en-france-flux-instantane-v2","irve_ems","stationnement-velo","stations_velo","ateliers-d-autoreparation-de-velo","amg_cycl_bnac","zfe_emprise","zfe_voie_exception","vo_st_stationmnt_vehi","velo_projete_troncon",
 "lieux_toilettes_publiques","points_eau_2","straswifi","lieux_decheteries","marches_ems","aires_ebat","canin_distri_canisac","bornes_proprete_urbaine",
 "mediatheques_bibliotheques","lieux_culture","mediation_numerique_lieux","lieux_structures-daccueil-petite-enfance",
 "point_apport_volontaire","dc_pav_borne_dalim","equipement_sport","canisite","deci_pei",
 "lieux_parcs","lieux_rafraichis","lieux_arbres-remarquables","patrimoine_arbore_point_vert","patrimoine_arbore"];
(function(){ var rk=function(s){ var i=PRIO.indexOf(s.id); return i<0?999:i; }; var idx=SV.map(function(s,i){ return [s,i]; });
  idx.sort(function(a,b){ return (rk(a[0])-rk(b[0]))||(a[1]-b[1]); }); SV.length=0; idx.forEach(function(x){ SV.push(x[0]); }); })();
var CATP={pra:"Le quotidien en ville : déchèteries, toilettes, points d'eau, Wi-Fi gratuit, marchés et coins pour les chiens.",cul:"Médiathèques, lieux culturels, aide au numérique et petite enfance.",live:"Ce qui bouge en ce moment : attente en mairie, état des routes, parkings, météo et trafic.",mob:"Vélos, voitures partagées, stationnement : tout pour circuler facilement.",eq:"Les équipements utiles autour de chez vous, du terrain de sport au point de tri.",env:"Les arbres et les espaces verts qui font respirer Strasbourg.",com:"Producteurs locaux et commerces de proximité.",soc:"Accessibilité et accueil, pour une ville ouverte à tous.",urb:"Parcelles, sections et communes : votre terrain en un geste.",cam:"Les webcams autour de Strasbourg : leur emplacement est visible par tous, le visionnage en direct fait partie de Premium.",esp:"Une image du ciel chaque jour et la Terre vue depuis l'espace."};
var CATE={pra:"🧭",cul:"🎭",cam:"📹",live:"⚡",mob:"🚲",eq:"🏀",env:"🌳",com:"🧺",soc:"♿",urb:"📐",esp:"🌌"};
var QBAR=["_carte","_cts","_park","occupation-parkings-temps-reel","lieux_toilettes_publiques","velhop_gbfs","prix-des-carburants-en-france-flux-instantane-v2","_meteo","irve_ems","points_eau_2","duree-dattente-aux-mairies-en-temps-reel","sirac_flux_trafic","lieux_decheteries","straswifi","marches_ems","mediatheques_bibliotheques","_cams","_air","autopartage_gbfs","lieux_rafraichis","lieux_parcs","aires_ebat","point_apport_volontaire","zfe_emprise","equipement_sport","viabilite-hivernale-etat-de-traitement-du-reseau-routier","deci_pei","patrimoine_arbore","parcelles_cadastrales","_apod"];
var UNE=["duree-dattente-aux-mairies-en-temps-reel","occupation-parkings-temps-reel","_meteo","_air","_cts","velhop_gbfs","_park","viabilite-hivernale-etat-de-traitement-du-reseau-routier"];
/* numéros d'urgence et de service nationaux (gratuits sauf mention) */
var NUMS=[["112","n112","Urgences","Numéro d'urgence européen, partout et en toutes circonstances"],["15","n15","SAMU","Urgence médicale"],["17","n17","Police secours","Agression, danger immédiat"],["18","n18","Pompiers","Incendie, accident, personne en danger"],["114","n114","Urgences par SMS","Pour les personnes sourdes, malentendantes ou qui ne peuvent pas parler"],["115","n115","Hébergement d'urgence","Samu social, sans-abri"],["3237","n3237","Pharmacie de garde","Service payant · trouver la pharmacie ouverte la plus proche"]];

/* ══════════ PRÉFÉRENCES (uniquement des réglages, jamais de données ; stockage du navigateur, comme le reste de l'app) ══════════ */
var PK="sgu_prefs";
var PR={v:4,theme:"light",gps:true,sort:"near",notif:{cts:1,mairie:1,park:1,meteo:1,routes:1,velo:0},phone:false,big:false,calm:false,layers:null,favS:[],favP:[],seen:[]};
function loadPrefs(){ try{ var o=JSON.parse(localStorage.getItem(PK)||"{}"); for(var k in o) if(o.hasOwnProperty(k)) PR[k]=o[k]; }catch(_){}
  if(!PR.notif||typeof PR.notif!=="object") PR.notif={cts:1,mairie:1,park:1,meteo:1,routes:1,velo:0};
  if(!Array.isArray(PR.favS)) PR.favS=[]; if(!Array.isArray(PR.favP)) PR.favP=[]; if(!Array.isArray(PR.seen)) PR.seen=[];
  if(Array.isArray(PR.layers)&&PR.layers.length){ LAYON={}; PR.layers.forEach(function(l){ LAYON[(l==="_tram"||l==="_bus")?"_live":l]=1; }); }
  if(PR.v!==5){ PR.v=5; PR.theme="light"; savePrefs(); } }
function savePrefs(){ try{ PR.seen=PR.seen.slice(-150); localStorage.setItem(PK,JSON.stringify(PR)); }catch(_){} }
function applyPrefs(){ var r=$("sgu"); if(!r) return; var dk=PR.theme==="dark"||(PR.theme==="auto"&&window.matchMedia&&window.matchMedia("(prefers-color-scheme: dark)").matches);
  r.classList.toggle("dk",!!dk); r.classList.toggle("big",!!PR.big); r.classList.toggle("calm",!!PR.calm);
  try{ var mt=document.querySelector('meta[name="theme-color"]'); if(mt&&ui.open){ if(ui.prevTheme==null) ui.prevTheme=mt.getAttribute("content"); mt.setAttribute("content",dk?"#000000":"#ffffff"); } }catch(_){} }
function appMode(){ var m="bus"; try{ m=localStorage.getItem("sg_mode")||"bus"; }catch(_){} return m; }
function isFavS(id){ return PR.favS.indexOf(id)>=0; }
function toggleFavS(id){ var i=PR.favS.indexOf(id); if(i>=0) PR.favS.splice(i,1); else PR.favS.unshift(id); savePrefs(); toast(i>=0?"Retiré de vos favoris":"Ajouté à vos favoris"); haptic(); return i<0; }
function placeKey(o){ return (o.ly||(ui.det&&ui.det.s.id)||"")+"|"+(o.stop||o.ref||o.t||"")+"|"+(o.g?o.g.lat.toFixed(4)+","+o.g.lon.toFixed(4):""); }
function isFavP(o){ var k=placeKey(o); return PR.favP.some(function(p){ return p.k===k; }); }
function toggleFavP(o){
  var k=placeKey(o), i=-1; PR.favP.forEach(function(p,j){ if(p.k===k) i=j; });
  if(i>=0) PR.favP.splice(i,1);
  else { var s=ui.det&&ui.det.s; PR.favP.unshift({k:k,svc:o.ly||(s&&s.id)||"",e:o.le||(o.cad?"📐":(s&&s.e))||"📍",t:(o.gen&&o.street?o.street:o.t)||"Lieu",a:addrLine(o),g:o.g,stop:o.stop||"",alt:o.stopAlt||[],cad:o.cad?1:0}); PR.favP=PR.favP.slice(0,40); }
  savePrefs(); toast(i>=0?"Retiré de vos lieux favoris":"Ajouté à vos lieux favoris"); haptic(); return i<0;
}
function haptic(){ try{ if(navigator.vibrate&&localStorage.getItem("sg_vibrate")!=="0") navigator.vibrate(12); }catch(_){} }

/* ══════════ STRUCTURE ══════════ */
function build(){
  if($("sgu")) return;
  var el=document.createElement("div");
  el.id="sgu"; el.setAttribute("role","dialog"); el.setAttribute("aria-modal","true"); el.setAttribute("aria-label","Services de Strasbourg");
  el.innerHTML=
  '<section class="u-view u-home"><div class="u-scroll" id="u-scroll">'+
    /* bandeau rouge façon Uber : position + cloche */
    '<div class="h-band" id="h-band"><div class="h-r1"><button class="h-loc" type="button" id="u-loc">'+IC.pin+'<span id="u-loct">Strasbourg</span>'+IC.chev+'</button>'+
    '<div class="h-acts"><button class="h-x h-theme" type="button" id="u-theme" aria-label="Passer en mode nuit ou jour"><svg class="h-sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/></svg><svg class="h-moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg></button><button class="h-x h-bell" type="button" id="u-bell" aria-label="Alertes en direct">'+IC.bell+'<b class="h-bdg" id="u-bdg" hidden></b></button><button class="h-x h-out" type="button" id="u-logout" aria-label="Se déconnecter"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="M16 17l5-5-5-5"/><path d="M21 12H9"/></svg></button>'+
    '<button class="h-x" type="button" id="u-close" aria-label="Fermer">'+IC.x+'</button></div></div><p class="h-hello" id="h-hello"></p></div>'+
    /* carte « en direct » : la ville en 3D (imagerie satellite + vrais tracés + trams en direct) */
    '<div class="h-livec" id="h-livec"><div class="h-lmap" id="h-lmap" role="button" tabindex="0" aria-label="Ouvrir la carte en direct"><div class="h-3d" id="h-3d"></div><span class="h-lpill"><i class="u-dot"></i>EN DIRECT</span><span class="h-lclk" id="h-lclk"></span></div>'+
      '<div class="h-lbody"><b class="h-lt" id="h-lt">Strasbourg en direct</b><span class="h-ls" id="h-ls">Connexion au réseau CTS…</span>'+
      '<div class="h-lhd"><span>En circulation maintenant</span><span class="h-lleg"><i class="g"></i>en route<i class="o"></i>au départ<i class="r"></i>arrêté</span></div>'+
      '<div class="h-lseg" id="h-lseg" aria-label="Trams par ligne et bus : véhicules en route maintenant"></div>'+
      '<div class="h-lact" id="h-lact"><button type="button" data-la="map">'+IC.map+'<span>Carte</span></button><button type="button" data-la="stops">'+IC.stop+'<span>Arrêts</span></button><button type="button" data-la="wx" class="h-wbtn" id="h-wbtn"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M2 12h2M20 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4"/></svg><span id="h-wtemp">—°</span></button></div>'+
      '<div class="h-lbdg" id="h-lbdg"></div></div></div>'+
    /* onglets façon Uber (Livraison · Trajets · À emporter) */
    '<div class="h-tabs" id="h-tabs" role="tablist"><button type="button" role="tab" data-ht="svc" class="on"><img alt="" data-ic="city"><span>Services</span></button>'+
      '<button type="button" role="tab" data-ht="dash"><img alt="" data-ic="gauge"><span>Dashboard</span></button><button type="button" role="tab" data-ht="fav"><img alt="" data-ic="star"><span>Favoris</span></button><i class="h-tabi" id="h-tabi"></i></div>'+
    '<div class="h-pane on" id="h-p-svc"><div class="h-head" id="h-head">'+
      '<div class="h-sin" id="h-sin">'+IC.search+'<input id="h-q" type="search" inputmode="search" enterkeyhint="search" autocomplete="off" placeholder="Service, arrêt, adresse…"/><button class="h-clr" type="button" id="h-qc" aria-label="Effacer">✕</button><button class="h-cancel" type="button" id="h-qx">Annuler</button></div>'+
      '<div class="h-qh"><b>Raccourcis</b><span>Faites glisser →</span></div>'+
      '<div class="h-quick" id="h-quick" role="toolbar" aria-label="Accès rapide"></div>'+
      '<div class="h-fil" id="h-fil" role="tablist"><button type="button" class="on" data-f="all">Tout</button><button type="button" data-f="live"><i class="u-dot"></i>En direct</button><button type="button" data-f="fav">'+IC.starf+'Favoris</button></div></div>'+
      '<div id="h-list"></div></div>'+
    '<div class="h-pane" id="h-p-dash"><div class="d-root" id="d-root"></div></div>'+
    '<div class="h-pane" id="h-p-fav"><div class="f-root" id="f-root"></div></div></div>'+
    '<div class="u-bsc" id="u-bsc"></div><div class="u-bp" id="u-bp" role="dialog" aria-label="Alertes en direct"><div class="u-bph"><div><b>Alertes en direct</b><span id="u-bps">Mise à jour en continu</span></div><button type="button" id="u-bpr">Tout marquer comme lu</button></div><div class="u-bpl" id="u-bpl"></div><button type="button" class="u-bpset" id="u-bpset">'+IC.gear+'Choisir mes alertes</button></div>'+
  '</section>'+
  /* barre du bas façon Uber : compte · Rechercher · carte */
  '<nav class="u-bb" id="u-bb" aria-label="Navigation"><button type="button" class="u-bbr" data-bb="set" aria-label="Compte et réglages">'+IC.user+'</button>'+
    '<button type="button" class="u-bbs" data-bb="search">'+IC.search+'<span>Rechercher</span></button><button type="button" class="u-bbm" data-bb="map" aria-label="Carte en direct">'+IC.map+'</button></nav>'+
  '<div class="u-scrim" id="u-scrim"></div>'+
  '<section class="u-view u-pg" id="u-pg"><div class="u-pgh"><button class="u-back" type="button" id="u-pgb" aria-label="Retour">'+IC.back+'</button><b id="u-pgt"></b><span class="u-pga" id="u-pga"></span></div><div class="u-pgb" id="u-pgbody"></div></section>'+
  '<section class="u-view u-pk" id="u-pk"><div class="k-head" id="k-head"><div class="k-r1"><button class="u-back" type="button" id="u-kb" aria-label="Retour">'+IC.back+'</button>'+'<div class="k-acts"><button class="u-back u-star" type="button" id="u-kstar" aria-label="Favori">'+IC.star+'</button><button class="u-back" type="button" id="u-kr" aria-label="Actualiser">'+IC.ref+'</button></div></div>'+'<div class="k-tt"><span class="k-e" id="u-ke"></span><div><h2 id="u-kt"></h2><p id="u-ks"></p></div></div>'+'<div class="h-sin k-sin" id="u-ksin">'+IC.search+'<input id="u-kq" type="search" inputmode="search" enterkeyhint="search" autocomplete="off" placeholder="Rechercher un lieu, une rue…"/><button class="h-clr" type="button" id="u-kqc" aria-label="Effacer">✕</button></div>'+'<div class="k-chips" id="u-kc" role="toolbar" aria-label="Tri et filtres"></div></div>'+'<div class="k-body" id="u-kl"></div>'+'<div class="k-bar" id="u-kbar"><button type="button" class="u-btn dark" id="u-kgo"></button></div></section>'+'<nav class="h-nav" id="h-nav" aria-label="Navigation"><button type="button" data-nv="list" class="on">'+IC.list+'<span>Services</span></button>'+
    '<button type="button" data-nv="map">'+IC.map+'<span>Carte</span></button><button type="button" data-nv="fav">'+IC.star+'<span>Favoris</span></button>'+
    '<button type="button" data-nv="set">'+IC.gear+'<span>Réglages</span></button></nav>'+
    '<section class="u-view u-det" id="u-det">'+
    '<div class="u-mv"><div class="u-mapfull" id="u-map"></div>'+
      '<button class="u-fbtn u-fb-back" type="button" id="u-dback" aria-label="Retour">'+IC.back+'</button>'+
      '<div class="u-ftitle"><span id="u-fti"></span></div>'+
      '<button class="u-fbtn u-fb-ref" type="button" id="u-dref" aria-label="Actualiser">'+IC.ref+'</button>'+
      '<div class="u-lay" id="u-lay" role="toolbar" aria-label="Filtres"></div>'+
      '<button class="u-zone" type="button" id="u-zone">Rechercher dans cette zone</button>'+
      '<button class="u-allb" type="button" id="u-all">'+IC.map+' Voir tous les lieux</button>'+
      '<button class="u-fbtn u-fb-me" type="button" id="u-dme" aria-label="Me localiser et me suivre">'+IC.me+'</button>'+
      '<button class="u-fbtn u-fb-rep" type="button" id="u-drep" aria-label="Signaler un contrôle, un radar, un accident ou des travaux"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3.5l9.5 16.5h-19z"/><path d="M12 10v4.5M12 17.4v.2"/></svg></button><div class="u-rp" id="u-rp"></div>'+
      '<button class="u-fbtn u-fb-flt" type="button" id="u-dflt" aria-label="Filtrer la carte : choisir ce qui s\'affiche">'+IC.flt+'<b class="u-fbdg" id="u-dfltn"></b></button><span class="u-fltip" id="u-fltip">Filtrer la carte</span>'+
      '<div class="u-sheet" id="u-sheet"><div class="u-grabz" id="u-grabz"><div class="u-grab"></div>'+
        '<div class="u-shh"><i id="u-she"></i><div style="min-width:0;flex:1"><h3 id="u-sht"></h3><p id="u-shs"></p></div><button type="button" class="u-star" id="u-shstar" aria-label="Favori">'+IC.star+'</button></div>'+
        '<div class="u-seg" id="u-seg"><button type="button" data-v="card" class="on">Sur la carte</button><button type="button" data-v="list" id="u-segl">Liste par rue</button></div>'+
        '<div class="u-live2" id="u-live2" role="group" aria-label="Trams et bus en direct"><button type="button" class="u-lv" data-lv="tram" data-st="wait"><i class="u-lvi" aria-hidden="true"><canvas width="120" height="120"></canvas><em>🚊</em></i><span class="u-lvt"><span class="u-lvl"><b class="u-lvn">—</b><em class="u-lvu">trams</em></span><u class="u-lvg">CONNEXION</u><small class="u-lvs">Flux CTS en cours de chargement</small></span><s class="u-lvd" aria-hidden="true"></s></button>'+
        '<button type="button" class="u-lv" data-lv="bus" data-st="wait"><i class="u-lvi" aria-hidden="true"><canvas width="120" height="120"></canvas><em>🚌</em></i><span class="u-lvt"><span class="u-lvl"><b class="u-lvn">—</b><em class="u-lvu">bus</em></span><u class="u-lvg">CONNEXION</u><small class="u-lvs">Flux CTS en cours de chargement</small></span><s class="u-lvd" aria-hidden="true"></s></button></div></div>'+
        '<div class="u-shb" id="u-shb"></div></div></div>'+
    '<div class="u-md"><header class="u-mh"><button class="u-back" type="button" id="u-mback" aria-label="Retour">'+IC.back+'</button><h3 id="u-mt"></h3>'+
      '<button class="u-back u-star" type="button" id="u-mstar" aria-label="Favori">'+IC.star+'</button><button class="u-back" type="button" id="u-mref" aria-label="Actualiser">'+IC.ref+'</button></header>'+
      '<div class="u-mb" id="sgu-db"><div class="sgu-meta" id="sgu-dm"></div><div id="sgu-dl"></div></div></div></section>'+
  '<section class="u-item" id="u-item"><div class="u-iscroll" id="u-iscroll"><div class="u-ihero"><div class="u-imap" id="u-imap"></div>'+
    '<button class="u-fbtn u-ib-back" type="button" id="u-iback" aria-label="Retour">'+IC.back+'</button>'+
    '<div class="u-ib-r"><button class="u-fbtn" type="button" id="u-istar" aria-label="Favori">'+IC.star+'</button></div><span class="u-emo" id="u-iemo"></span></div>'+
    '<div class="u-ibody" id="u-ibody"></div></div>'+
    '<div class="u-ibar"><button class="u-btn dark" type="button" id="u-igo">'+IC.nav+' Y aller</button></div></section>'+
  '<div class="u-asc" id="u-asc"><div class="u-as" id="u-as"></div></div>'+
  '<div class="u-toast" id="u-toast" role="status" aria-live="polite"></div>';
  document.body.appendChild(el);
  v3Bind();
  /* accueil */
  $("u-close").onclick=function(){ close(true); };
  $("u-loc").onclick=function(){ toggleNear(); };
  $("u-bell").onclick=function(){ ui.bell?closeBell():openBell(); };
  $("u-theme").onclick=function(){ var dk=$("sgu").classList.contains("dk"); PR.theme=dk?"light":"dark"; savePrefs(); applyPrefs(); haptic(); toast(dk?"Mode jour":"Mode nuit"); };
  $("u-bsc").onclick=function(){ closeBell(); };
  $("u-bpr").onclick=function(){ ALERTS.forEach(function(a){ if(PR.seen.indexOf(a.k)<0) PR.seen.push(a.k); }); savePrefs(); renderBell(); };
  $("u-bpset").onclick=function(){ closeBell(); openSettings(); };
  $("u-bpl").onclick=function(e){ var b=e.target.closest("[data-svc]"); if(!b) return; var k=b.getAttribute("data-k"); if(PR.seen.indexOf(k)<0){ PR.seen.push(k); savePrefs(); } closeBell(); openDet(b.getAttribute("data-svc")); };
  var hq=$("h-q");
  hq.addEventListener("input",function(){ $("h-sin").classList.toggle("has",!!hq.value); filterHome(hq.value); });
  $("h-qc").onclick=function(){ hq.value=""; $("h-sin").classList.remove("has"); filterHome(""); hq.focus(); };
  $("h-fil").onclick=function(e){ var b=e.target.closest("[data-f]"); if(!b) return; ui.fil=b.getAttribute("data-f"); var bs=this.querySelectorAll("button"); for(var i=0;i<bs.length;i++) bs[i].classList.toggle("on",bs[i]===b); filterHome($("h-q").value); };
  $("h-nav").onclick=function(e){ var b=e.target.closest("[data-nv]"); if(!b) return; var v=b.getAttribute("data-nv"); haptic();
    if(v==="map") openDet("_carte"); else if(v==="fav") openFavs(); else if(v==="set") openSettings(); else { closePg(); $("u-scroll").scrollTo({top:0,behavior:"smooth"}); } };
  $("u-scroll").addEventListener("scroll",function(){ var hd=$("h-head"), pn=$("h-p-svc"); hd.classList.toggle("sc",!!pn&&this.scrollTop>pn.offsetTop-2); this.style.setProperty("--hh",hd.offsetHeight+"px"); $("sgu").classList.toggle("scd",this.scrollTop>120); },{passive:true});
  $("u-scroll").onclick=homeClicks;
  /* pages */
  $("u-pgb").onclick=function(){ closePg(); };
  $("u-pgbody").onclick=pgClicks;
  $("u-pga").onclick=function(e){ if(e.target.closest("[data-go]")){ ui.favEdit=!ui.favEdit; openFavs(); } };
  bindPk();
  /* fiche service */
  $("u-dback").onclick=$("u-mback").onclick=function(){ closeDet(); };
  $("u-dref").onclick=$("u-mref").onclick=function(){ if(ui.det){ loadDet(false); toast("Actualisé"); } };
  $("u-shstar").onclick=$("u-mstar").onclick=function(){ if(!ui.det) return; var on=toggleFavS(ui.det.s.id); starUI(); };
  $("u-dme").onclick=function(){ followToggle(); };
  $("u-dflt").onclick=function(){ openFilters(); };
  $("u-drep").onclick=function(){ rpOpen(); };
  $("u-live2").onclick=function(e){ var b=e.target.closest("[data-lv]"); if(!b||!ui.det) return; fitVeh(b.getAttribute("data-lv")); };
  $("u-all").onclick=function(){ var D=ui.det; if(!D) return; D.keys=null; D.ext.all=1; D.fitNext=true; allBtn(); haptic(); loadDet(false); };
  $("u-zone").onclick=function(){ if(!ui.det||!ui.map) return; var c=ui.map.getCenter(); ui.det.center={lat:c.lat,lon:c.lng}; ui.det.zone=true; $("u-zone").classList.remove("on"); loadDet(false); };
  $("u-seg").onclick=function(e){ var b=e.target.closest("[data-v]"); if(!b) return; setView(b.getAttribute("data-v"),true); };
  /* fiche lieu */
  $("u-iback").onclick=function(){ closeItem(); };
  $("u-igo").onclick=function(){ if(ui.item) mapsSheet(ui.item); };
  $("u-istar").onclick=function(){ if(!ui.item) return; toggleFavP(ui.item); starUI(); };
  $("u-asc").onclick=function(e){ if(e.target===this||e.target.closest(".u-asx")) closeAs(); };
  el.addEventListener("keydown",function(e){ if(e.key==="Escape") backStep(); });
  sheetDrag();
  /* aucun conteneur plein écran ne doit défiler (focus clavier, scrollIntoView…) : la carte reste toujours calée */
  ["u-det","u-item","u-pg"].forEach(function(id){ var e=$(id); if(e) e.addEventListener("scroll",function(){ if(this.scrollTop||this.scrollLeft){ this.scrollTop=0; this.scrollLeft=0; } }); });
  var mv=el.querySelector(".u-mv"); if(mv) mv.addEventListener("scroll",function(){ if(this.scrollTop||this.scrollLeft){ this.scrollTop=0; this.scrollLeft=0; } });
  el.addEventListener("scroll",function(){ if(this.scrollTop||this.scrollLeft){ this.scrollTop=0; this.scrollLeft=0; } });
  window.addEventListener("resize",function(){ if(ui.det&&!ui.det.media) layoutSheet(); });
  try{ window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change",function(){ if(PR.theme==="auto") applyPrefs(); }); }catch(_){}
}
function toast(t){ var e=$("u-toast"); if(!e) return; e.textContent=t; e.classList.add("on"); clearTimeout(toast._t); toast._t=setTimeout(function(){ e.classList.remove("on"); },2000); }
function starUI(){
  var D=ui.det; if(D){ var on=isFavS(D.s.id), b=$("u-shstar"), m=$("u-mstar"); [b,m].forEach(function(x){ if(x){ x.classList.toggle("on",on); x.innerHTML=on?IC.starf:IC.star; x.hidden=D.s.id==="_carte"; } }); }
  var it=ui.item, s2=$("u-istar"); if(it&&s2){ var on2=isFavP(it); s2.classList.toggle("on",on2); s2.innerHTML=on2?IC.starf:IC.star; }
  var cs=document.querySelector('#u-shb [data-a="fav"]'); if(cs&&D&&D.items[D.sel]){ var on3=isFavP(D.items[D.sel]); cs.classList.toggle("on",on3); cs.innerHTML=on3?IC.starf:IC.star; }
}
function nearUI(){ var on=!!(ui.near&&POS), t=$("u-loct"); if(t) t.textContent=on?"Autour de moi":"Strasbourg"; var cn=$("u-cnear"); if(cn) cn.classList.toggle("on",on); var lb=$("u-loc"); if(lb) lb.classList.toggle("on",on); }
function toggleNear(){
  if(ui.near){ ui.near=false; ui.nearOff=true; nearUI(); toast("Résultats autour du centre de Strasbourg"); refreshNearViews(); return; }
  ui.nearOff=false; toast("Localisation…");
  locate(true).then(function(p){ if(!p){ toast("Position indisponible - activez la localisation"); return; } ui.near=true; nearUI(); toast("Résultats autour de vous"); refreshNearViews(); });
}
function refreshNearViews(){ if(ui.pg==="fav") openFavs(); if(ui.pk){ ui.pk.center=refPoint(); loadPk(false); } if(ui.det&&!ui.det.media&&!ui.det.keys){ ui.det.center=refPoint(); loadDet(false); } renderHome(); }
function refPoint(){ return (ui.near&&POS)?POS:CENTER; }

/* ══════════ ACCUEIL : liste de tous les services ══════════ */
function icoHTML(id,e){ var LK=window.SGLineKey, LI=window.SGIcon; if(LK&&LI&&LK[id]) return LI(LK[id],"sgi-l"); var k=icoKey(id); return k?'<img alt="" data-ic="'+k+'"'+(ICO[k]?' src="'+ICO[k]+'" class="ok"':'')+'><em>'+e+'</em>':'<em class="solo">'+e+'</em>'; }
function hrow(s,i){
  return '<button type="button" class="h-row" style="--i:'+i+'" data-id="'+esc(s.id)+'" data-live="'+(s.live?1:0)+'" data-k="'+esc(norm(s.t+" "+s.d+" "+s.k+" "+(SHORT[s.id]||"")))+'">'+
    '<i class="h-ic">'+icoHTML(s.id,s.e)+'</i><div class="h-m"><b><span class="h-tt">'+esc(s.t)+'</span>'+(s.live?'<span class="h-live"><i></i>EN DIRECT</span>':'')+(isFavS(s.id)?'<span class="h-fav">'+IC.starf+'</span>':'')+'</b>'+
    '<span class="h-s" data-s="'+esc(s.id)+'"><span class="u-sk"></span></span><em>'+esc(s.d)+'</em></div>'+CHEV+'</button>';
}
function renderHome(){
  $("h-quick").innerHTML='<button type="button" class="h-q'+(ui.near&&POS?" on":"")+'" id="u-cnear"><i class="h-qi"><img alt="" data-ic="pin"'+(ICO.pin?' src="'+ICO.pin+'" class="ok"':'')+'><em>📍</em></i><span>Autour de moi</span></button>'+
    QBAR.map(function(id){ var s=svById(id)||(id==="_carte"?CARTE:null); if(!s) return ""; return '<button type="button" class="h-q" data-id="'+id+'"><i class="h-qi">'+icoHTML(id,s.e)+'</i><span>'+esc(id==="_carte"?"Carte":(SHORT[id]||s.t))+'</span></button>'; }).join("");
  var h="", i=0;
  h+='<section class="h-sec h-une" data-sec="une"><div class="h-sh h-sh2 h-shx"><span>À la une à Strasbourg</span><em class="h-shl"><i class="u-dot"></i>En direct</em></div><div class="h-unel">'+UNE.map(function(id){ var s=svById(id);
    return '<button type="button" class="h-ut" data-id="'+id+'"><span class="h-uimg" data-aer="'+id+'"><span class="h-ubdg">'+icoHTML(id,s.e)+'</span><span class="h-ulive"><i></i>EN DIRECT</span></span><span class="h-ub"><b class="h-utl">'+esc(s.t)+'</b><span class="h-utv" data-s="'+id+'"><span class="u-sk"></span></span><em>'+esc(s.d)+'</em></span></button>'; }).join("")+'</div></section>';
  h+='<div id="h-favs"></div>';
  HSEC.forEach(function(c){ var list=SV.filter(function(s){ return s.c===c[0]; }); if(!list.length) return;
    h+='<section class="h-sec" data-sec="'+c[0]+'"><button type="button" class="h-sh" data-cat="'+c[0]+'"><span>'+esc(c[1])+(SDESC[c[0]]?'<small class="h-sd">'+esc(SDESC[c[0]])+'</small>':'')+'</span><em>Tout voir · '+list.length+' '+CHEV+'</em></button>'+list.map(function(s){ return hrow(s,i++); }).join("")+'</section>'; });
  h+='<section class="h-sec" data-sec="nums"><div class="h-sh h-sh2"><span>Numéros utiles</span><em>appel direct</em></div>'+NUMS.map(function(n,j){
    return '<a class="h-row h-num" style="--i:'+(i+j)+'" href="tel:'+n[0]+'" data-k="'+esc(norm(n[2]+" "+n[3]+" "+n[0]+" urgence numero telephone"))+'"><i>'+(IC[n[1]]||n[1])+'</i><div class="h-m"><b><span class="h-tt">'+esc(n[2])+'</span><span class="h-nb">'+n[0]+'</span></b><em>'+esc(n[3])+'</em></div><span class="h-call">'+IC.phone+'</span></a>'; }).join("")+'</section>';
  h+='<div id="h-res"></div><div class="h-empty" id="h-empty" hidden></div><div class="h-foot">'+SV.length+' services · '+(ui.near&&POS?"triés autour de vous":"Strasbourg et Eurométropole")+'</div>';
  $("h-list").innerHTML=h;
  renderFavHome();
  SV.forEach(function(s){ paintSum(s); });
  requestAnimationFrame(function(){ var hd=$("h-head"); if(hd) $("u-scroll").style.setProperty("--hh",hd.offsetHeight+"px"); });
  filterHome($("h-q").value); applyIcons(); aerials();
}
function renderFavHome(){
  var w=$("h-favs"); if(!w) return;
  var fs=PR.favS.map(svById).filter(Boolean), fp=PR.favP.slice(0,4);
  if(!fs.length&&!fp.length){ w.innerHTML=""; return; }
  w.innerHTML='<section class="h-sec" data-sec="fav"><button type="button" class="h-sh" data-go="fav"><span>Mes favoris</span><em>Tout voir · '+(fs.length+PR.favP.length)+' '+CHEV+'</em></button>'+
    fp.map(function(p,j){ return favPlaceRow(p,j); }).join("")+fs.map(function(s,j){ return hrow(s,j+fp.length); }).join("")+'</section>';
  fp.forEach(function(p){ favLive(p); }); fs.forEach(function(s){ paintSum(s); });
}
function favPlaceRow(p,i){
  var d=POS&&p.g?distKm(POS,p.g):null;
  return '<button type="button" class="h-row" style="--i:'+i+'" data-fp="'+esc(p.k)+'" data-k="'+esc(norm(p.t+" "+p.a))+'"><i>'+p.e+'</i><div class="h-m"><b><span class="h-tt">'+esc(p.t)+'</span><span class="h-fav">'+IC.starf+'</span></b>'+
    '<span class="h-s" data-fpv="'+esc(p.k)+'">'+(p.svc&&LIVEFAV[svcMode(p.svc)]?'<span class="u-sk"></span>':'<b>'+esc(p.a||"")+'</b>')+'</span><em>'+esc([p.a&&LIVEFAV[svcMode(p.svc)]?p.a:"",d!=null?dtxt(d):""].filter(Boolean).join(" · ")||(svById(p.svc)||{}).t||"")+'</em></div>'+CHEV+'</button>';
}
var LIVEFAV={wait:1,park:1,gbfs:1,stop:1};
function svcMode(id){ if(id==="_stops") return "stop"; var s=svById(id); return s?s.m:""; }
/* valeur en direct d'un lieu favori (attente, places, vélos, prochains passages) */
function favLive(p){
  var m=svcMode(p.svc), put=function(t,cls){ var ns=document.querySelectorAll('#sgu [data-fpv="'+p.k.replace(/"/g,'\\"')+'"]'); for(var i=0;i<ns.length;i++){ ns[i].innerHTML='<b class="'+(cls||"")+'">'+esc(t)+'</b>'; } };
  if(!LIVEFAV[m]||!p.g) return;
  if(m==="stop"){ departures(p.stop,p.alt,null).then(function(l){ put(l.length?l.slice(0,3).map(function(x){ return x.line+" · "+(x.min<=0?"à l'approche":x.min+" min"); }).join("   "):"Aucun passage dans l'heure"); }).catch(function(){ put("Horaires indisponibles"); }); return; }
  var s=svById(p.svc), pick=function(items){ var best=null,bd=1e9; items.forEach(function(o){ if(!o.g) return; var d=distKm(p.g,o.g); if(d<bd){ bd=d; best=o; } }); return bd<.06?best:null; };
  var pr=m==="gbfs"?gbfsLive(s.id).then(function(g){ return g.st?normGbfs(s,g.st,null):[]; }):records(s.id,{limit:m==="wait"?100:5,near:p.g}).then(function(x){ return withGeo(s,normItems(s,x,null)); });
  pr.then(function(items){ var o=pick(items); if(!o){ put("Momentanément indisponible"); return; }
    var t=m==="wait"?(o.val!=null?Math.round(o.val)+" min d'attente":(o.stat||"—")):m==="park"?(o.closed?"Fermé":(o.val!=null?fmt(o.val)+" "+agr(o.val,"place libre","places libres"):"—")):(o.val!=null?o.val+(s.id==="autopartage_gbfs"?" véhicule"+(o.val>1?"s":""):" vélo"+(o.val>1?"s":""))+" disponible"+(o.val>1?"s":""):"—");
    put(t,o.lv); }).catch(function(){ put("Momentanément indisponible"); });
}
function filterHome(q){
  var n=norm(q).trim(), ws=n?n.split(/\s+/):[], secs=document.querySelectorAll("#h-list .h-sec"), tot=0, f=ui.fil;
  for(var i=0;i<secs.length;i++){ var sec=secs[i], sid=sec.getAttribute("data-sec"), rows=sec.querySelectorAll(".h-row"), c=0;
    if(sid==="une"){ sec.hidden=!!n||f!=="all"; continue; }
    for(var j=0;j<rows.length;j++){ var r=rows[j], k=r.getAttribute("data-k")||"", ok=ws.every(function(w){ return k.indexOf(w)>=0; });
      if(ok&&f==="live") ok=r.getAttribute("data-live")==="1";
      if(ok&&f==="fav") ok=sid==="fav";
      if(ok&&f!=="all"&&sid==="nums") ok=false;
      r.hidden=!ok; if(ok) c++; }
    if(sid==="fav"&&f==="all"&&n) { /* garde la section si résultats */ }
    sec.hidden=!c; tot+=c; }
  var em=$("h-empty");
  if(f==="fav"&&!PR.favS.length&&!PR.favP.length){ em.hidden=false; em.innerHTML='<b>Aucun favori pour l\'instant</b><br>Touchez ☆ sur un service ou un lieu pour le retrouver ici, avec ses infos en direct.'; }
  else { em.hidden=!!tot||!n; em.textContent=n?"Aucun service ne correspond à « "+q.trim()+" ».":""; }
  if(n.length>=2) searchMore(q); else $("h-res").innerHTML="";
}
/* recherche élargie : arrêts CTS, adresses, autres données de la ville */
var SMT=null;
function searchMore(q){
  clearTimeout(SMT); var qq=String(q||"").trim(), w=$("h-res"); if(qq.length<2){ w.innerHTML=""; return; }
  SMT=setTimeout(function(){
    var n=norm(qq), parts={stops:"",addr:"",od:""};
    function paint(){ if(norm($("h-q").value).trim()!==n) return; w.innerHTML=parts.stops+parts.addr+parts.od; if(parts.stops||parts.addr||parts.od) $("h-empty").hidden=true; }
    allStops().then(function(a){ var seen={}, r=[];
      a.forEach(function(s){ var nm=norm(s.name); if(nm.indexOf(n)>=0&&!seen[nm]){ seen[nm]=1; r.push(s); } });
      var ref=refPoint(); r.sort(function(x,y){ var a1=norm(x.name).indexOf(n)===0?0:1, b1=norm(y.name).indexOf(n)===0?0:1; return a1-b1||distKm(ref,{lat:x.lat,lon:x.lon})-distKm(ref,{lat:y.lat,lon:y.lon}); });
      r=r.slice(0,6); if(!r.length) return;
      parts.stops='<section class="h-sec"><div class="h-sh h-sh2"><span>Arrêts bus & tram</span><em>'+r.length+'</em></div>'+r.map(function(s,i){ var ls=(s.lines||[]).map(lineLbl).filter(function(v,j,x){ return v&&x.indexOf(v)===j; }).slice(0,8);
        return '<button type="button" class="h-row" style="--i:'+i+'" data-stop="'+esc(s.ref)+'" data-la="'+s.lat+'" data-lo="'+s.lon+'"><i>🚏</i><div class="h-m"><b><span class="h-tt">'+esc(tc(s.name))+'</span></b>'+(ls.length?'<span class="h-lines">'+ls.map(function(l){ return '<em class="u-ln'+(/^[A-F]$/i.test(l)?" tram":"")+'">'+esc(l)+'</em>'; }).join("")+'</span>':'')+'<em>'+(POS?dtxt(distKm(POS,{lat:s.lat,lon:s.lon}))+' · ':'')+'Prochains passages en direct</em></div>'+CHEV+'</button>'; }).join("")+'</section>';
      paint(); }).catch(function(){});
    if(qq.length>=3){
      var ref=refPoint(), u1="https://api-adresse.data.gouv.fr/search/?limit=15&q="+encodeURIComponent(qq)+"&lat="+ref.lat+"&lon="+ref.lon;
      getJSON(u1,8000).catch(function(){ return getJSON("https://data.geopf.fr/geocodage/search?limit=15&q="+encodeURIComponent(qq)+"&lat="+ref.lat+"&lon="+ref.lon,8000); }).then(function(r){
        /* uniquement Strasbourg et alentours (la Base Adresse renvoie toute la France) */
        var fs=((r&&r.features)||[]).filter(function(f){ var c=f.geometry&&f.geometry.coordinates; return c&&isFinite(c[1])&&distKm(CENTER,{lat:+c[1],lon:+c[0]})<=40; }).slice(0,5); if(!fs.length) return;
        parts.addr='<section class="h-sec"><div class="h-sh h-sh2"><span>Adresses</span><em>'+fs.length+'</em></div>'+fs.map(function(f,i){ var p=f.properties||{}, c=f.geometry&&f.geometry.coordinates||[];
          return '<button type="button" class="h-row" style="--i:'+i+'" data-adr="'+esc(p.label||"")+'" data-la="'+c[1]+'" data-lo="'+c[0]+'"><i>📍</i><div class="h-m"><b><span class="h-tt">'+esc(p.name||p.label||"")+'</span></b><em>'+esc([p.postcode,p.city].filter(Boolean).join(" "))+'</em></div>'+CHEV+'</button>'; }).join("")+'</section>';
        paint(); }).catch(function(){});
      getJSON(ODS.replace(/datasets\/$/,"datasets")+"?limit=8&where="+encodeURIComponent('search("'+qq.replace(/["\\]/g,"")+'")')).then(function(r){
        var arr=(r.results||[]).filter(function(d){ return !svById(d.dataset_id); }); if(!arr.length) return;
        parts.od='<section class="h-sec"><div class="h-sh h-sh2"><span>Autres données de la ville</span><em>'+arr.length+'</em></div>'+arr.map(function(d,i){ var md=(d.metas&&d.metas.default)||{}, t=md.title||d.dataset_id, nb=md.records_count;
          return '<button type="button" class="h-row" style="--i:'+i+'" data-od="'+esc(d.dataset_id)+'" data-t="'+esc(t)+'"><i>🗂️</i><div class="h-m"><b><span class="h-tt">'+esc(t)+'</span></b>'+(nb!=null?'<em>'+fmt(nb)+' éléments sur la carte</em>':'')+'</div>'+CHEV+'</button>'; }).join("")+'</section>';
        paint(); }).catch(function(){});
    }
  },300);
}
function homeClicks(e){
  if(e.target.closest("#u-cnear")){ toggleNear(); return; }
  var g=e.target.closest("[data-go]"); if(g){ if(g.getAttribute("data-go")==="fav") openFavs(); return; }
  var ct=e.target.closest("[data-cat]"); if(ct){ openCat(ct.getAttribute("data-cat")); return; }
  var st=e.target.closest("[data-stop]"); if(st){ openDet("_carte",{focus:{lat:+st.getAttribute("data-la"),lon:+st.getAttribute("data-lo"),stop:st.getAttribute("data-stop")}}); return; }
  var ad=e.target.closest("[data-adr]"); if(ad){ openDet("_carte",{focus:{lat:+ad.getAttribute("data-la"),lon:+ad.getAttribute("data-lo"),label:ad.getAttribute("data-adr")}}); return; }
  var fp=e.target.closest("[data-fp]"); if(fp){ openFavPlace(fp.getAttribute("data-fp")); return; }
  var od=e.target.closest("[data-od]"); if(od){ openDet(od.getAttribute("data-od"),{t:od.getAttribute("data-t")}); return; }
  var c2=e.target.closest("[data-id]"); if(c2) openDet(c2.getAttribute("data-id"));
}
var SUM={};
function paintSum(s,force){
  var put=function(t,err){ var ns=document.querySelectorAll('#sgu [data-s="'+s.id+'"]'); for(var i=0;i<ns.length;i++){ var n=ns[i], html=(s.live&&!err&&!n.classList.contains("h-utv")?'<i class="u-dot"></i>':'')+'<b>'+esc(String(t).replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]/gu,"").replace(/^\s+/,""))+'</b>'; if(n.innerHTML!==html){ n.innerHTML=html; n.classList.toggle("err",!!err); n.classList.remove("u-upd"); void n.offsetWidth; n.classList.add("u-upd"); } } };
  if(SUM[s.id]&&!force){ put(SUM[s.id].t,SUM[s.id].e); return; }
  queue(function(){ return summary(s).then(function(t){ SUM[s.id]={t:t}; put(t); },function(){ SUM[s.id]={t:"Momentanément indisponible",e:1}; put(SUM[s.id].t,1); }); });
}
var Q=[],act=0;
function queue(fn){ Q.push(fn); pump(); }
function pump(){ while(act<4&&Q.length){ act++; Q.shift()().then(done,done); } function done(){ act--; pump(); } }

/* ══════════ PAGES : catégorie, favoris, réglages ══════════ */
function openPg(kind,title,html,act){
  ui.pg=kind; $("u-pgt").textContent=title; $("u-pga").innerHTML=act||""; $("u-pgbody").innerHTML=html; $("u-pgbody").scrollTop=0;
  $("u-pg").classList.add("on"); $("u-pg").setAttribute("data-k",kind);
  var nb=document.querySelectorAll("#h-nav [data-nv]"); for(var i=0;i<nb.length;i++){ var v=nb[i].getAttribute("data-nv"); nb[i].classList.toggle("on",(kind==="fav"&&v==="fav")||(kind==="set"&&v==="set")); }
}
function closePg(){ if(!ui.pg) return; ui.pg=null; $("u-pg").classList.remove("on"); var nb=document.querySelectorAll("#h-nav [data-nv]"); for(var i=0;i<nb.length;i++) nb[i].classList.toggle("on",nb[i].getAttribute("data-nv")==="list"); renderFavHome(); filterHome($("h-q").value); }
function openCat(c){
  var sec=null; HSEC.forEach(function(x){ if(x[0]===c) sec=x; }); if(!sec) return;
  var list=SV.filter(function(s){ return s.c===c; });
  openPg("cat",sec[1],'<div class="c-hero"><span class="c-e">'+CATE[c]+'</span><h2>'+esc(sec[1])+'</h2><p>'+esc(CATP[c]||"")+'</p><span class="c-n">'+list.length+' service'+(list.length>1?'s':'')+(list.some(function(s){ return s.live; })?' · en direct':'')+'</span></div>'+list.map(function(s,i){ return hrow(s,i); }).join(""));
  list.forEach(function(s){ paintSum(s); });
}
function openFavs(){
  var fs=PR.favS.map(svById).filter(Boolean), fp=PR.favP;
  var h=(!fs.length&&!fp.length)?'<div class="c-empty"><span>☆</span><b>Retrouvez ici vos lieux et services préférés</b><p>Touchez l\'étoile sur une mairie, un arrêt, un parking ou un service : vous verrez ici son attente, ses places ou ses prochains passages, en direct.</p><button type="button" class="u-btn dark" data-go="list">Parcourir les services</button></div>':
    (fp.length?'<div class="h-sh h-sh2"><span>Mes lieux</span><em>'+fp.length+'</em></div>'+fp.map(function(p,i){ return favPlaceRow(p,i); }).join(""):"")+
    (fs.length?'<div class="h-sh h-sh2"><span>Mes services</span><em>'+fs.length+'</em></div>'+fs.map(function(s,i){ return hrow(s,i); }).join(""):"");
  openPg("fav","Mes favoris",h,(fs.length||fp.length)?'<button type="button" class="u-pgl" data-go="edit">'+(ui.favEdit?"Terminer":"Modifier")+'</button>':"");
  $("u-pg").classList.toggle("edit",!!ui.favEdit);
  fp.forEach(function(p){ favLive(p); }); fs.forEach(function(s){ paintSum(s); });
}
function openFavPlace(k){
  var p=null; PR.favP.forEach(function(x){ if(x.k===k) p=x; }); if(!p) return;
  if(ui.favEdit&&ui.pg==="fav"){ PR.favP=PR.favP.filter(function(x){ return x.k!==k; }); savePrefs(); openFavs(); return; }
  var svc=p.svc==="_stops"||!svById(p.svc)?"_carte":p.svc;
  openDet(svc,{focus:{lat:p.g.lat,lon:p.g.lon,stop:p.stop||"",key:k}});
}
function pgClicks(e){
  var g=e.target.closest("[data-go]"); if(g){ var v=g.getAttribute("data-go"); if(v==="list") closePg(); else if(v==="edit"){ ui.favEdit=!ui.favEdit; openFavs(); } return; }
  var fp=e.target.closest("[data-fp]"); if(fp){ openFavPlace(fp.getAttribute("data-fp")); return; }
  var c2=e.target.closest("[data-id]"); if(c2){ var id=c2.getAttribute("data-id"); if(ui.favEdit&&ui.pg==="fav"){ toggleFavS(id); openFavs(); return; } openDet(id); return; }
  var t=e.target.closest("[data-set]"); if(t) setClick(t,e);
}

/* ── réglages ── */
function seg(name,val,opts){ return '<div class="s-seg" data-set="'+name+'">'+opts.map(function(o){ return '<button type="button" data-v="'+o[0]+'" class="'+(String(val)===String(o[0])?"on":"")+'">'+o[1]+'</button>'; }).join("")+'</div>'; }
function tog(name,on,t,d){ return '<button type="button" class="s-row" data-set="'+name+'" role="switch" aria-checked="'+(on?"true":"false")+'"><div><b>'+t+'</b>'+(d?'<span>'+d+'</span>':'')+'</div><i class="s-sw'+(on?" on":"")+'"></i></button>'; }
function openSettings(){
  var gp=appPos()||POS, perm=(typeof Notification!=="undefined")?Notification.permission:"unsupported";
  var h='<div class="s-grp"><div class="s-h">Apparence</div><div class="s-card"><div class="s-row s-col"><div><b>Thème</b><span>Clair (par défaut), noir profond, ou comme votre téléphone</span></div>'+seg("theme",PR.theme,[["light","Clair"],["dark","Noir"],["auto","Auto"]])+'</div>'+
    tog("big",PR.big,"Texte plus grand","Agrandit les textes et les boutons de cette page")+tog("calm",PR.calm,"Réduire les animations","Transitions instantanées")+'</div></div>'+
    '<div class="s-grp"><div class="s-h">Localisation</div><div class="s-card">'+tog("gps",PR.gps,"Utiliser ma position à l'ouverture","Trie automatiquement tout ce qui est autour de vous")+
    '<div class="s-row s-info"><div><b>'+(gp?"Position active":"Position non disponible")+'</b><span>'+(gp?(gp.acc?"Précision d'environ "+Math.round(gp.acc)+" m":"Suivi en continu"):"Autorisez la localisation pour voir ce qui est autour de vous")+'</span></div>'+(gp?'<i class="s-ok">●</i>':'<button type="button" class="s-btn" data-set="gpsnow">Activer</button>')+'</div></div></div>'+
    '<div class="s-grp"><div class="s-h">Listes et carte</div><div class="s-card"><div class="s-row s-col"><div><b>Ordre des listes</b><span>Comment classer les lieux d\'un service</span></div>'+seg("sort",PR.sort,[["near","Les plus proches"],["az","De A à Z"]])+'</div>'+
    '<div class="s-row s-col"><div><b>Sur la carte de la ville</b><span>Ce qui s\'affiche à l\'ouverture</span></div><div class="s-chips" data-set="layers">'+LAYERS.map(function(l){ return '<button type="button" data-v="'+l[0]+'" class="'+(LAYON[l[0]]?"on":"")+'"><span class="s-ci">'+brIco(l[0],l[1])+'</span>'+esc(l[2])+'</button>'; }).join("")+'</div></div></div></div>'+
    '<div class="s-grp"><div class="s-h">Alertes de la cloche</div><div class="s-card">'+
      tog("n_cts",PR.notif.cts,"Trafic bus et tram","Travaux, déviations, arrêts non desservis")+tog("n_mairie",PR.notif.mairie,"Mairies","Le guichet le plus rapide, ouvertures et fermetures")+
      tog("n_park",PR.notif.park,"Parkings","Parkings complets ou presque complets")+tog("n_meteo",PR.notif.meteo,"Météo","Pluie, neige, orage ou vent fort dans les prochaines heures")+
      tog("n_routes",PR.notif.routes,"Routes en hiver","Déneigement et salage en cours")+tog("n_velo",PR.notif.velo,"Vélhop autour de moi","Vélos disponibles à la station la plus proche")+
      tog("phone",PR.phone&&perm==="granted","Notifications sur le téléphone",perm==="denied"?"Bloquées dans les réglages du navigateur":"Recevoir les nouvelles alertes même dans une autre page de l'app")+'</div></div>'+
    '<div class="s-grp"><div class="s-h">Favoris</div><div class="s-card"><div class="s-row s-info"><div><b>'+(PR.favP.length+PR.favS.length)+' favori'+(PR.favP.length+PR.favS.length>1?"s":"")+'</b><span>'+PR.favP.length+' lieu'+(PR.favP.length>1?"x":"")+' · '+PR.favS.length+' service'+(PR.favS.length>1?"s":"")+'</span></div>'+((PR.favP.length+PR.favS.length)?'<button type="button" class="s-btn danger" data-set="clearfav">'+(ui.clr?"Confirmer":"Tout effacer")+'</button>':'')+'</div></div></div>'+
    '<div class="s-grp"><div class="s-h">Application Strass Go</div><div class="s-card">'+
      '<button type="button" class="s-row s-go" data-set="cl_info"><div><b>Mon compte & Premium</b><span>Profil, abonnement, préférences de l\'application</span></div>'+CHEV+'</button>'+
      '<button type="button" class="s-row s-go" data-set="cl_map"><div><b>Carte de la ville</b><span>Tram, bus, parkings, services… et « Y aller » depuis chaque lieu</span></div>'+CHEV+'</button>'+
      '<button type="button" class="s-row s-go" data-set="cl_search"><div><b>Recherche avancée</b><span>Adresses, arrêts, lignes, commerces</span></div>'+CHEV+'</button>'+
      '<button type="button" class="s-row s-go" data-set="cl_favs"><div><b>Arrêts favoris & alertes de passage</b><span>Prévenu 2 min avant votre bus ou tram</span></div>'+CHEV+'</button>'+
      '</div></div>'+
    '<div class="s-grp"><div class="s-card"><button type="button" class="s-row" data-set="reset"><div><b>Rétablir les réglages par défaut</b></div></button></div></div>'+
    '<div class="s-brand"><img src="'+(window.SG_LOGO_FULL||window.SG_LOGO||"icon-512.png")+'" alt="Strass Go" width="150" height="170" loading="lazy" decoding="async"/><span>Toute la mobilité de Strasbourg, en direct</span></div>'+
    '<div class="s-grp"><div class="s-card s-out"><button type="button" class="s-row s-logout" data-set="logout"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="M16 17l5-5-5-5"/><path d="M21 12H9"/></svg><div><b>'+(ui.lo?"Touchez encore pour confirmer":"Se déconnecter")+'</b><span>'+esc((function(){ try{ return (JSON.parse(localStorage.getItem("sg_user")||"{}").email)||"Quitter votre compte sur cet appareil"; }catch(_){ return "Quitter votre compte sur cet appareil"; } })())+'</span></div></button></div></div>'+
    '<div class="h-foot">Services de Strasbourg · Strass Go<br><span id="u-adm" class="u-adm">By Brice Jct · Alpha OS · Strasbourg</span></div>';
  openPg("set","Réglages",h);
}
function setClick(t,e){
  var k=t.getAttribute("data-set"), b=e.target.closest("button[data-v]");
  if(/^cl_/.test(k)){ classicGo(k.slice(3)); return; }
  if(k==="theme"&&b){ PR.theme=b.getAttribute("data-v"); savePrefs(); applyPrefs(); openSettings(); return; }
  if(k==="sort"&&b){ PR.sort=b.getAttribute("data-v"); savePrefs(); openSettings(); return; }
  if(k==="layers"&&b){ var id=b.getAttribute("data-v"); if(LAYON[id]){ if(Object.keys(LAYON).length<=1){ toast("Gardez au moins une couche"); return; } delete LAYON[id]; } else LAYON[id]=1; PR.layers=Object.keys(LAYON); savePrefs(); openSettings(); return; }
  if(k==="big"){ PR.big=!PR.big; savePrefs(); applyPrefs(); openSettings(); return; }
  if(k==="calm"){ PR.calm=!PR.calm; savePrefs(); applyPrefs(); openSettings(); return; }
  if(k==="gps"){ PR.gps=!PR.gps; savePrefs(); if(PR.gps){ locate(true).then(function(p){ if(p){ ui.near=true; ui.nearOff=false; nearUI(); } openSettings(); }); } else openSettings(); return; }
  if(k==="gpsnow"){ locate(true).then(function(p){ if(p){ ui.near=true; ui.nearOff=false; nearUI(); toast("Position activée"); } else toast("Localisation refusée ou indisponible"); openSettings(); }); return; }
  if(/^n_/.test(k)){ var c=k.slice(2); PR.notif[c]=PR.notif[c]?0:1; savePrefs(); openSettings(); computeAlerts(); return; }
  if(k==="phone"){ if(PR.phone){ PR.phone=false; savePrefs(); openSettings(); return; }
    if(typeof Notification==="undefined"){ toast("Notifications non prises en charge ici"); return; }
    Promise.resolve(Notification.permission==="granted"?"granted":Notification.requestPermission()).then(function(r){ PR.phone=r==="granted"; savePrefs(); toast(PR.phone?"Notifications activées":"Notifications refusées"); openSettings(); }); return; }
  if(k==="clearfav"){ if(!ui.clr){ ui.clr=1; openSettings(); setTimeout(function(){ ui.clr=0; },4000); return; } ui.clr=0; PR.favS=[]; PR.favP=[]; savePrefs(); toast("Favoris effacés"); openSettings(); return; }
  if(k==="logout"){ if(!ui.lo){ ui.lo=1; openSettings(); setTimeout(function(){ if(ui.lo){ ui.lo=0; } },5000); return; } ui.lo=0; try{ window.SGLogout&&window.SGLogout(); }catch(_){} return; }
  if(k==="reset"){ var keep={favS:PR.favS,favP:PR.favP}; PR={v:4,theme:"light",gps:true,sort:"near",notif:{cts:1,mairie:1,park:1,meteo:1,routes:1,velo:0},phone:false,big:false,calm:false,layers:null,favS:keep.favS,favP:keep.favP,seen:PR.seen};
    LAYON={"_live":1,"_stops":1,"_cams":1,"duree-dattente-aux-mairies-en-temps-reel":1,"occupation-parkings-temps-reel":1,"velhop_gbfs":1}; savePrefs(); applyPrefs(); toast("Réglages rétablis"); openSettings(); return; }
}

/* ══════════ CLOCHE : alertes calculées en direct à partir des vraies données ══════════ */
var ALERTS=[], ALT=0;
function computeAlerts(){
  var my=++ALT, N=PR.notif, jobs=[];
  if(N.cts) jobs.push(ctsMessages().then(function(a){ return a.slice(0,8).map(function(m){ return {k:"cts|"+m.t,ic:"🚋",tag:"Trafic",t:m.t,d:m.d?String(m.d).slice(0,140):"",lines:m.lines,svc:"_cts",sev:"warn"}; }); }).catch(function(){ return []; }));
  if(N.mairie) jobs.push(records("duree-dattente-aux-mairies-en-temps-reel",{limit:100}).then(function(x){ var it=normItems(svById("duree-dattente-aux-mairies-en-temps-reel"),x,null), out=[];
      var v=it.filter(function(o){ return o.val!=null; }).sort(function(a,b){ return a.val-b.val; });
      if(v.length) out.push({k:"mairie|best|"+v[0].t+"|"+Math.round(v[0].val/5),ic:"🏛️",tag:"Mairies",t:"Attente la plus courte : "+Math.round(v[0].val)+" min",d:v[0].t,svc:"duree-dattente-aux-mairies-en-temps-reel",sev:"ok"});
      var prev=ui.mPrev||{}, now={}; it.forEach(function(o){ if(o.stat){ now[o.t]=o.stat; if(prev[o.t]&&prev[o.t]!==o.stat) out.push({k:"mairie|st|"+o.t+"|"+o.stat+"|"+Date.now(),ic:"🏛️",tag:"Mairies",t:o.t+(o.stat==="Ouvert"?" vient d'ouvrir":" vient de fermer"),d:"",svc:"duree-dattente-aux-mairies-en-temps-reel",sev:o.stat==="Ouvert"?"ok":"bad"}); } }); ui.mPrev=now;
      return out; }).catch(function(){ return []; }));
  if(N.park) jobs.push(records("occupation-parkings-temps-reel",{limit:100}).then(function(x){ var it=normItems(svById("occupation-parkings-temps-reel"),x,null);
      var full=it.filter(function(o){ return !o.closed&&o.val===0; }), low=it.filter(function(o){ return !o.closed&&o.val>0&&o.tot&&o.val/o.tot<=.08; });
      var out=full.slice(0,4).map(function(o){ return {k:"park|full|"+o.t,ic:"🅿️",tag:"Parkings",t:o.t+" est complet",d:o.tot?"0 place libre sur "+fmt(o.tot):"",svc:"occupation-parkings-temps-reel",sev:"bad"}; });
      low.slice(0,3).forEach(function(o){ out.push({k:"park|low|"+o.t+"|"+Math.round(o.val/10),ic:"🅿️",tag:"Parkings",t:o.t+" presque complet",d:fmt(o.val)+" "+agr(o.val,"place libre","places libres")+" sur "+fmt(o.tot),svc:"occupation-parkings-temps-reel",sev:"warn"}); });
      return out; }).catch(function(){ return []; }));
  if(N.meteo) jobs.push(meteo().then(function(w){ var c=w.current||{}, h=w.hourly||{}, out=[], day=new Date().toDateString();
      if((c.precipitation||0)>0) out.push({k:"meteo|now|"+day+"|"+new Date().getHours(),ic:"🌧️",tag:"Météo",t:"Il pleut en ce moment",d:wmo(c.weather_code)[1]+" · "+Math.round(c.temperature_2m)+"°",svc:"_meteo",sev:"warn"});
      if((c.wind_speed_10m||0)>=50) out.push({k:"meteo|wind|"+day,ic:"💨",tag:"Météo",t:"Vent fort : "+Math.round(c.wind_speed_10m)+" km/h",d:"Prudence à vélo et à trottinette",svc:"_meteo",sev:"warn"});
      for(var i=1;i<(h.time||[]).length&&i<8;i++){ var code=h.weather_code[i], pr=h.precipitation_probability?h.precipitation_probability[i]:0, hr=new Date(h.time[i]).getHours();
        if([71,73,75,77,85,86].indexOf(code)>=0){ out.push({k:"meteo|snow|"+day+"|"+hr,ic:"❄️",tag:"Météo",t:"Neige attendue vers "+hr+" h",d:"Pensez à vérifier l'état des routes",svc:"_meteo",sev:"warn"}); break; }
        if(code>=95){ out.push({k:"meteo|storm|"+day+"|"+hr,ic:"⛈️",tag:"Météo",t:"Orage possible vers "+hr+" h",d:"",svc:"_meteo",sev:"bad"}); break; }
        if(pr>=70&&!(c.precipitation>0)){ out.push({k:"meteo|rain|"+day+"|"+hr,ic:"☔",tag:"Météo",t:"Pluie probable vers "+hr+" h",d:"Risque de "+pr+" %",svc:"_meteo",sev:"warn"}); break; } }
      return out; }).catch(function(){ return []; }));
  if(N.routes) jobs.push(records("viabilite-hivernale-etat-de-traitement-du-reseau-routier",{limit:100}).then(function(x){ var it=normItems(svById("viabilite-hivernale-etat-de-traitement-du-reseau-routier"),x,null), c=it.filter(function(o){ return o.lv==="warn"||o.lv==="bad"; }).length;
      return c?[{k:"routes|"+new Date().toDateString()+"|"+c,ic:"❄️",tag:"Routes",t:c+" circuit"+(c>1?"s":"")+" de déneigement en cours",d:"Salage et déneigement des routes",svc:"viabilite-hivernale-etat-de-traitement-du-reseau-routier",sev:"warn"}]:[]; }).catch(function(){ return []; }));
  if(N.velo&&POS) jobs.push(gbfsLive("velhop_gbfs").then(function(g){ if(!g.st||!g.st.length) return []; var n=nearestN(normGbfs(svById("velhop_gbfs"),g.st,POS),POS,1)[0]; if(!n) return [];
      return [{k:"velo|"+n.t+"|"+n.val,ic:"🚲",tag:"Vélhop",t:(n.val||0)+" vélo"+(n.val>1?"s":"")+" à "+n.t,d:"Station la plus proche · "+dtxt(n.km||n.dc||0),svc:"velhop_gbfs",sev:n.val>0?"ok":"bad"}]; }).catch(function(){ return []; }));
  Promise.all(jobs).then(function(arrs){ if(my!==ALT) return; var all=[]; arrs.forEach(function(a){ all=all.concat(a); });
    var order={bad:0,warn:1,ok:2}; all.sort(function(a,b){ var na=PR.seen.indexOf(a.k)<0?0:1, nb=PR.seen.indexOf(b.k)<0?0:1; return na-nb||order[a.sev]-order[b.sev]; });
    var fresh=all.filter(function(a){ return PR.seen.indexOf(a.k)<0&&!(ui.notified||{})[a.k]; });
    if(PR.phone&&ui.alertsOnce&&fresh.length&&typeof Notification!=="undefined"&&Notification.permission==="granted") fresh.slice(0,3).forEach(phoneNotify);
    ui.notified=ui.notified||{}; fresh.forEach(function(a){ ui.notified[a.k]=1; });
    ALERTS=all; ui.alertsOnce=true; renderBell(); });
}
function phoneNotify(a){ var opt={body:a.d||a.tag,tag:"sgu-"+a.k.slice(0,60),icon:"icon-192.png",badge:"icon-192.png"};
  try{ if(navigator.serviceWorker&&navigator.serviceWorker.ready){ navigator.serviceWorker.ready.then(function(r){ r.showNotification(a.ic+" "+a.t,opt); }).catch(function(){ new Notification(a.ic+" "+a.t,opt); }); } else new Notification(a.ic+" "+a.t,opt); }catch(_){} }
function renderBell(){
  var unread=ALERTS.filter(function(a){ return PR.seen.indexOf(a.k)<0; }).length, b=$("u-bdg");
  if(b){ b.hidden=!unread; b.textContent=unread>9?"9+":unread; }
  var bl=$("u-bell"); if(bl) bl.classList.toggle("u-rg",unread>0&&!ui.bellRang); if(unread) ui.bellRang=true;
  var l=$("u-bpl"); if(!l) return;
  $("u-bps").textContent=ALERTS.length?(unread?unread+" nouvelle"+(unread>1?"s":"")+" · ":"")+ALERTS.length+" alerte"+(ALERTS.length>1?"s":"")+" en cours":"Tout est calme pour le moment";
  l.innerHTML=ALERTS.length?ALERTS.map(function(a,i){ var nw=PR.seen.indexOf(a.k)<0;
    return '<button type="button" class="u-al '+a.sev+(nw?" new":"")+'" style="--i:'+i+'" data-svc="'+esc(a.svc)+'" data-k="'+esc(a.k)+'"><i>'+(a.svc==="_meteo"?'<em class="solo">'+a.ic+'</em>':icoHTML(a.svc,a.ic))+'</i><div><small>'+esc(a.tag)+(nw?'<b class="u-new">Nouveau</b>':'')+'</small><b>'+esc(a.t)+'</b>'+(a.d?'<span>'+esc(a.d)+'</span>':'')+
      ((a.lines&&a.lines.length)?'<span class="h-lines">'+a.lines.slice(0,6).map(function(x){ var l2=lineLbl(x); return '<em class="u-ln'+(/^[A-F]$/i.test(l2)?" tram":"")+'">'+esc(l2)+'</em>'; }).join("")+'</span>':'')+'</div></button>'; }).join(""):
    '<div class="u-bpe"><span>✨</span><b>Aucune alerte en ce moment</b><p>Le trafic, les mairies, les parkings et la météo sont surveillés en continu.</p></div>';
  applyIcons(l);
}
function openBell(){ ui.bell=true; renderBell(); $("u-bp").classList.add("on"); $("u-bsc").classList.add("on"); $("sgu").classList.add("bell-on"); $("u-bell").classList.remove("u-rg"); haptic(); }
function closeBell(){ if(!ui.bell) return; ui.bell=false; $("u-bp").classList.remove("on"); $("u-bsc").classList.remove("on"); $("sgu").classList.remove("bell-on");
  ALERTS.forEach(function(a){ if(PR.seen.indexOf(a.k)<0) PR.seen.push(a.k); }); savePrefs(); renderBell(); }

/* ══════════ OUVERTURE / FERMETURE ══════════ */
function open(){
  build();
  var el=$("sgu"); if(ui.open) return;
  loadPrefs(); ui.open=true; el.classList.add("open"); applyPrefs(); nearUI();
  ui.prevOv=document.documentElement.style.overflow; document.documentElement.style.overflow="hidden";
  try{ history.pushState({sgu:1},""); ui.hist=true; }catch(e){ ui.hist=false; }
  renderHome();
  var ap=appPos(); if(ap){ POS=ap; if(PR.gps&&!ui.nearOff){ ui.near=true; nearUI(); } }
  else if(PR.gps) locate(true).then(function(p){ if(p&&!ui.nearOff){ ui.near=true; nearUI(); renderFavHome(); } });
  clearInterval(ui.gps); ui.gps=setInterval(gpsTick,2000);
  computeAlerts(); v3Open();
  ui.cyc=Date.now(); clearInterval(ui.timer);
  ui.timer=setInterval(function(){
    if(!ui.open||document.hidden) return;
    if(Date.now()-ui.cyc>=LIVE_MS){ ui.cyc=Date.now(); SV.forEach(function(s){ if(s.live&&document.querySelector('#sgu [data-s="'+s.id+'"]')) paintSum(s,true); }); computeAlerts();
      PR.favP.forEach(function(p){ if(document.querySelector('#sgu [data-fpv="'+p.k.replace(/"/g,'\\"')+'"]')) favLive(p); }); }
  },1000);
}
function gpsTick(){ var q=appPos(); if(!q) return; POS=q; if(PR.gps&&!ui.near&&!ui.nearOff){ ui.near=true; nearUI(); }
  var D=ui.det; if(D&&D.meMk){ try{ D.meMk.setLatLng([q.lat,q.lon]); if(D.acc) { D.acc.setLatLng([q.lat,q.lon]); if(q.acc) D.acc.setRadius(q.acc); } }catch(_){} if(ui.follow&&ui.map){ try{ centerOn(q.lat,q.lon,null,true); }catch(_){} } } }
function close(fromUI){
  if(!ui.open) return;
  closeAs(); closeItem(true); closeDet(true); closePk(); closePg(); closeBell();
  ui.open=false; $("sgu").classList.remove("open"); v3Close(); MAIN.on=false; $("sgu").classList.remove("main");
  document.documentElement.style.overflow=ui.prevOv||"";
  try{ var mt=document.querySelector('meta[name="theme-color"]'); if(mt&&ui.prevTheme!=null){ mt.setAttribute("content",ui.prevTheme); ui.prevTheme=null; } }catch(_){}
  clearInterval(ui.timer); clearInterval(ui.gps); SUM={}; META={}; RG={}; Q.length=0; STOPS=null; ALERTS=[];
  if(fromUI&&ui.hist){ ui.suppress=true; try{ history.back(); }catch(e){ ui.suppress=false; } }
  ui.hist=false;
}
function backStep(){
  if(typeof PK!=="undefined"&&PK.on){ pkClose(); return true; }
  if(ui.as){ closeAs(); return true; }
  if(ui.bell){ closeBell(); return true; }
  if(ui.item){ closeItem(); return true; }
  if(ui.det){ closeDet(); return true; }
  if(ui.pk){ closePk(); return true; }
  if(ui.pg){ closePg(); return true; }
  if($("sgu").classList.contains("srch")){ exitSearch(); return true; }
  if(ui.htab&&ui.htab!=="svc"){ setHomeTab("svc"); return true; }
  return false;
}
window.addEventListener("popstate",function(e){
  if(ui.suppress){ ui.suppress=false; if(e.stopImmediatePropagation) e.stopImmediatePropagation(); return; }
  if(!ui.open) return;
  if(e.stopImmediatePropagation) e.stopImmediatePropagation();
  if(backStep()){ try{ history.pushState({sgu:1},""); }catch(_){} return; }
  /* menu principal : on reste dans l'app (comme l'accueil d'origine), on remonte simplement en haut */
  if(MAIN.on){ try{ history.pushState({sgu:1},""); }catch(_){} var sc=$("u-scroll"); if(sc) sc.scrollTo({top:0,behavior:"smooth"}); return; }
  ui.hist=false; close(false);
},true);

/* ══════════ CARTE DE LA VILLE : toutes les données sur une carte, avec filtres ══════════ */
var CARTE={id:"_carte",t:"Carte de la ville",d:"",e:"🗺️",cc:"#0B0B0C",m:"multi",u:"lieux",live:1};
var LAYERS=[["_live","🚊","Trams & bus en direct"],["_stops","🚏","Arrêts bus & tram"],["_cams","📹","Caméras"],["sirac_flux_trafic","🚦","Trafic routier"],["alertes-de-circulation","⚠️","Alertes circulation"],["duree-dattente-aux-mairies-en-temps-reel","🏛️","Mairies"],["occupation-parkings-temps-reel","🅿️","Parkings"],["_pr","🅿️","Parkings-relais P+R"],["velhop_gbfs","🚲","Vélhop"],["autopartage_gbfs","🚗","Autopartage"],["deci_pei","🚒","Bornes incendie"],["equipement_sport","🏀","Sport"],["point_apport_volontaire","♻️","Points de tri"],["stationnement-velo","🔒","Arceaux vélo"],["patrimoine_arbore","🌳","Arbres"],["prix-des-carburants-en-france-flux-instantane-v2","⛽","Stations essence"],["frequentation-en-temps-reel-des-piscines","🏊","Piscines"],["frequentation-en-temps-reel-patinoire-iceberg","⛸️","Patinoire Iceberg"],["amg_cycl_bnac","🚴","Pistes cyclables"]];
/* v8 : la Carte de la ville liste TOUS les services cartographiables (dont les 21 ajouts), pas seulement une sélection */
(function(){ var have={}; LAYERS.forEach(function(l){ have[l[0]]=1; });
  SV.forEach(function(s){ if(have[s.id]||s.id.charAt(0)==="_"||s.m==="cad"||s.id==="limites_de_communes") return; LAYERS.push([s.id,s.e,s.t]); have[s.id]=1; }); })();
var LAYON={"_live":1,"_stops":1,"_cams":1,"duree-dattente-aux-mairies-en-temps-reel":1,"occupation-parkings-temps-reel":1,"velhop_gbfs":1};
function tx(v){ if(v==null) return ""; if(typeof v==="string"||typeof v==="number") return String(v); if(Array.isArray(v)) return tx(v[0]); if(typeof v==="object") return tx(v.value!=null?v.value:(v._!=null?v._:"")); return ""; }
var STOPS=null;
function allStops(){
  try{ if(typeof St!=="undefined"&&St&&St.quays&&St.quays.size){ var a=[], byL={}; St.quays.forEach(function(q){ var k=q.logical||q.name; (byL[k]=byL[k]||[]).push(q.ref); }); St.quays.forEach(function(q){ if(isFinite(q.lat)&&isFinite(q.lng)){ var k=q.logical||q.name; a.push({ref:q.ref,alt:[q.logical,q.code].filter(function(x){ return x&&x!==q.ref; }),sib:(byL[k]||[]).filter(function(x){ return x!==q.ref; }).slice(0,5),name:q.name,lat:+q.lat,lon:+q.lng,lines:q.lines||[],tram:!!q.tram}); } }); if(a.length) return Promise.resolve(a); } }catch(_){}
  if(STOPS) return Promise.resolve(STOPS);
  if(typeof Api==="undefined"||!Api.stops) return Promise.reject(new Error("Arrêts indisponibles"));
  return Api.stops().then(function(d){ var out=[];
    (function w(o){ if(!o||typeof o!=="object") return; if(Array.isArray(o)){ o.forEach(w); return; }
      if(o.StopPointRef&&(o.Location||o.location)){ var L2=o.Location||o.location, la=parseFloat(L2.Latitude!=null?L2.Latitude:L2.latitude), lo=parseFloat(L2.Longitude!=null?L2.Longitude:L2.longitude);
        if(isFinite(la)&&isFinite(lo)) out.push({ref:tx(o.StopPointRef),name:tx(o.StopName)||tx(o.StopPointRef),lat:la,lon:lo,lines:[].concat((o.Lines&&(o.Lines.LineRef||o.Lines))||[]).map(tx).filter(Boolean)}); return; }
      for(var k in o) w(o[k]); })(d);
    STOPS=out; return out; });
}
function lineLbl(l){ return String(l||"").replace(/^.*:/,"").replace(/^0+(?=\d)/,""); }
function stopItems(c,uNear,n){
  return allStops().then(function(a){ return a.map(function(q){ return {q:q,d:distKm(c,{lat:q.lat,lon:q.lon})}; }).sort(function(x,y){ return x.d-y.d; }).slice(0,n).map(function(z){ var q=z.q, ls=(q.lines||[]).map(lineLbl).filter(function(v,i,s){ return v&&s.indexOf(v)===i; });
    return {g:{lat:q.lat,lon:q.lon},t:tc(q.name),stop:q.ref,stopAlt:q.alt||[],stopSib:q.sib||[],stopName:tc(q.name),lines:ls,tram:q.tram||ls.some(function(x){ return /^[A-F]$/i.test(x); }),lv:"",vh:"🚏",lbl:"",kv:ls.length?[["Lignes desservies",ls.join(", ")]]:[],km:uNear?distKm(uNear,{lat:q.lat,lon:q.lon}):null,dc:z.d,key:"st|"+q.ref,city:"",street:"",num:""}; }); });
}
function departures(ref,alt,sib){
  if(typeof Api==="undefined"||!Api.sm) return Promise.reject(new Error("Horaires indisponibles"));
  var main=[ref].concat(alt||[]).filter(function(x,i,a){ return x&&a.indexOf(x)===i; });
  /* quai précis, puis code logique / code court si vide (même logique que l'app) */
  var p1=main.reduce(function(p,r){ return p.then(function(res){ return res&&res.length?res:depOne(r); }); },Promise.resolve(null)).then(function(r){ return (r||[]).map(function(x){ x.side=1; return x; }); });
  /* autres quais du même arrêt = sens opposé : lecture seule, mêmes données CTS */
  var ps=(sib||[]).slice(0,4).map(function(r){ return depOne(r).catch(function(){ return []; }); });
  return Promise.all([p1].concat(ps)).then(function(all){ var seen={}, out=[];
    all.forEach(function(l){ (l||[]).forEach(function(x){ var k=x.line+"|"+x.dest+"|"+x.t; if(seen[k]) return; seen[k]=1; out.push(x); }); });
    return out.sort(function(a,b){ return a.t-b.t; }); });
}
function depOne(ref){
  return Api.sm(ref).then(function(d){ var vis=[];
    (function w(o){ if(!o||typeof o!=="object") return; if(Array.isArray(o)){ o.forEach(w); return; } if(o.MonitoredVehicleJourney||o.monitoredVehicleJourney){ vis.push(o); return; } for(var k in o) w(o[k]); })(d);
    var now=Date.now(), JM=(typeof St!=="undefined"&&St&&St.jmap)?St.jmap:null;
    return vis.map(function(v){ var j=v.MonitoredVehicleJourney||v.monitoredVehicleJourney||{}, c=j.MonitoredCall||j.monitoredCall||{};
      var te=Date.parse(tx(c.ExpectedDepartureTime)||tx(c.ExpectedArrivalTime)), ta=Date.parse(tx(c.AimedDepartureTime)||tx(c.AimedArrivalTime));
      var t=isNaN(te)?ta:te, line=lineLbl(tx(j.PublishedLineName)||tx(j.LineRef)), fv=j.FramedVehicleJourneyRef||{};
      var dest=tc(tx(j.DestinationName)||tx(j.DirectionName)||tx(c.DestinationDisplay)), jk=tx(j.DatedVehicleJourneyRef)||tx(fv.DatedVehicleJourneyRef)||tx(j.VehicleRef)||"";
      var jr=(JM&&jk&&JM.get(jk))||null, stops=[];
      if(jr&&jr.calls){ var nm=null; jr.calls.forEach(function(cl){ if(cl.t>=t-45000&&cl.name!==nm){ stops.push(tc(cl.name)); nm=cl.name; } }); stops=stops.slice(1); if(!dest||dest==="—") dest=tc(jr.term||""); }
      return {line:line,dest:dest,t:t,min:isNaN(t)?null:Math.max(0,Math.round((t-now)/60000)),aimed:isNaN(ta)?null:ta,rt:!isNaN(te),
        delay:(!isNaN(te)&&!isNaN(ta))?Math.round((te-ta)/60000):null,atStop:/true/i.test(tx(c.VehicleAtStop)),stops:stops,dirRef:tx(j.DirectionRef),mode:tx(j.VehicleMode).toLowerCase()}; })
      .filter(function(x){ return x.min!=null&&x.line; }).sort(function(a,b){ return a.t-b.t; }).slice(0,12);
  });
}
function hm(t){ try{ return new Date(t).toLocaleTimeString("fr-FR",{hour:"2-digit",minute:"2-digit"}); }catch(_){ return ""; } }
function depHTML(list,here){
  if(!list.length) return '<div class="u-dep-e">Aucun passage annoncé dans l\'heure. Fin de service ou données indisponibles pour cet arrêt.</div>';
  var g={}, ord=[];
  list.forEach(function(x){ var k=x.line+"|"+(x.dest||"—"); if(!g[k]){ g[k]={line:x.line,dest:x.dest,side:x.side,rows:[],stops:[]}; ord.push(k); } var G=g[k]; if(G.rows.length<4) G.rows.push(x); if(x.stops&&x.stops.length>G.stops.length) G.stops=x.stops; if(x.side) G.side=1; });
  return ord.map(function(k){ var G=g[k], tram=/^[A-F]$/i.test(G.line), f=G.rows[0];
    var chips=G.rows.map(function(x,i){ var dl=x.delay==null?"":(x.delay>0?'<i class="u-late">+'+x.delay+' min</i>':'<i class="u-ont">à l\'heure</i>');
      return '<span class="u-ch'+(i?"":" first")+'"><b>'+(x.atStop||x.min<=0?"À quai":x.min+" min")+'</b><small>'+hm(x.t)+(x.rt?" · temps réel":" · théorique")+'</small>'+dl+'</span>'; }).join("");
    var st=G.stops.length?'<div class="u-via"><small>Arrêts desservis ensuite</small><span>'+G.stops.slice(0,8).map(esc).join(" › ")+(G.stops.length>8?" › … › "+esc(G.stops[G.stops.length-1]):"")+'</span></div>':'';
    return '<div class="u-dg"><div class="u-dr"><b class="u-ln'+(tram?" tram":"")+'"'+(tram?' style="background:'+lineCol(G.line,"tram")+'"':'')+'>'+esc(G.line)+'</b><span class="u-dd"><small>'+(G.side?"Direction · ce côté de la rue":"Direction · sens opposé")+'</small><b>'+esc(G.dest||"—")+'</b></span></div><div class="u-chs">'+chips+'</div>'+st+'</div>'; }).join("");
}
function fillDep(o,el){
  if(!el||!o||!o.stop) return; el.innerHTML='<div class="u-skr" style="height:44px"></div><div class="u-skr" style="height:44px"></div>';
  function go(first){ departures(o.stop,o.stopAlt,o.stopSib).then(function(l){ if(el.isConnected){ el.innerHTML=depHTML(l); el.setAttribute("data-upd",hm(Date.now())); } }).catch(function(){ if(el.isConnected&&first) el.innerHTML='<div class="u-dep-e">Horaires momentanément indisponibles.</div>'; }); }
  go(true); clearInterval(el._dt); el._dt=setInterval(function(){ if(!el.isConnected){ clearInterval(el._dt); return; } if(!document.hidden) go(false); },20000);   /* passages rafraîchis toutes les 20 s, comme la fiche d'origine */
}
function lineCol(l,m){ try{ if(typeof lc==="function") return lc(l,m); }catch(_){} return m==="tram"?"#C8102E":"#0B0B0C"; }
function nearestN(a,c,n){ return a.filter(function(o){ return o.g; }).map(function(o){ o.dc=distKm(c,o.g); return o; }).sort(function(x,y){ return x.dc-y.dc; }).slice(0,n); }
function loadLayer(l,c,uNear){
  var id=l[0], s2=svById(id);
  function tag(a){ a.forEach(function(o){ o.ly=id; o.le=l[1]; o.lyn=l[2]; if(o.key.indexOf(id+"|")!==0) o.key=id+"|"+o.key; if(o.g&&o.dc==null) o.dc=distKm(c,o.g); }); return a; }
  if(id==="_live") return Promise.resolve([]);
  if(id==="_cams") return Promise.resolve(tag(nearestN(camItems(c,uNear),c,300)));
  if(id==="_stops") return stopItems(c,uNear,250).then(tag);
  if(id==="_pr") return prItems(c,uNear).then(tag);
  if(s2.m==="gbfs") return gbfsLive(id).then(function(g){ return tag(g.st&&g.st.length?nearestN(normGbfs(s2,g.st,uNear),c,50):normItems(s2,g.x,uNear)); });
  return records(id,{limit:50,near:c}).then(function(x){ return withGeo(s2,normItems(s2,x,uNear)); }).then(function(a){ a.forEach(function(o){ if(o.g&&uNear&&o.km==null) o.km=distKm(uNear,o.g); }); return tag(a); });
}
/* parkings-relais P+R : même flux CTS que la carte de l'app (Api.pr, lecture seule, rien de nouveau côté Worker) */
function prItems(c,uNear){
  if(typeof Api==="undefined"||!Api||typeof Api.pr!=="function") return Promise.resolve([]);
  return Api.pr().then(function(d){ var arr=[];
    (function scan(o){ if(arr.length) return; if(Array.isArray(o)&&o.length&&typeof o[0]==="object"){ arr=o; return; } if(o&&typeof o==="object") for(var k in o) scan(o[k]); })(d);
    return arr.map(function(p,i){
      var lat=parseFloat(p.Latitude!=null?p.Latitude:p.latitude), lon=parseFloat(p.Longitude!=null?p.Longitude:p.longitude); if(!isFinite(lat)||!isFinite(lon)) return null;
      var g={lat:lat,lon:lon}, name=String(p.Designation||p.name||"").trim()||"Parking-relais", fr=p.AvailableParkingSpots!=null?+p.AvailableParkingSpots:(p.available!=null?+p.available:NaN), tt=p.TotalParkingSpots!=null?+p.TotalParkingSpots:(p.total!=null?+p.total:NaN), op=!(p.Open===false||p.open===false);
      var o={g:g,t:"P+R "+name,city:"",street:"",num:"",ref:"",val:isFinite(fr)?fr:null,tot:isFinite(tt)?tt:null,closed:!op,stat:op?"Ouvert":"Fermé",kv:[]};
      o.lv=o.closed?"bad":(o.val==null?"":(o.tot?(o.val/o.tot>.2?"ok":(o.val>0?"warn":"bad")):(o.val>20?"ok":(o.val>0?"warn":"bad"))));
      o.vh=o.closed?'<span style="font-size:12px;font-weight:800">Fermé</span>':(o.val!=null?fmt(o.val):"–")+'<small>'+(o.val!=null&&o.val<=1?"libre":"libres")+'</small>'; o.lbl=o.closed?"Fermé":(o.val!=null?fmt(o.val):"");
      if(o.tot) o.kv.push(["Places au total",fmt(o.tot)]); if(o.val!=null&&o.tot) o.kv.push(["Occupation",Math.round((1-o.val/o.tot)*100)+" %"]); o.kv.push(["État",o.stat]);
      var acc=String(p.AccessInformation_FR||"").trim(); if(acc) o.kv.push(["Accès",acc]);
      if(p.LastUpdate){ var du=new Date(p.LastUpdate); if(!isNaN(du)) o.kv.push(["Mis à jour",du.toLocaleTimeString("fr-FR",{hour:"2-digit",minute:"2-digit"})]); }
      o.key="pr|"+name+"|"+lat.toFixed(5)+","+lon.toFixed(5); o.dc=distKm(c,g); if(uNear) o.km=distKm(uNear,g); return o; }).filter(Boolean);
  });
}
var LYERR={};
function loadMulti(c,uNear){
  var on=LAYERS.filter(function(l){ return LAYON[l[0]]; });
  return Promise.all(on.map(function(l){ return loadLayer(l,c,uNear).then(function(a){ delete LYERR[l[0]]; return a; }).catch(function(){ LYERR[l[0]]=1; return []; }); })).then(function(arrs){ var all=[]; arrs.forEach(function(a){ all=all.concat(a); }); return all; });
}
function renderLayers(){
  var b=$("u-lay"); if(!b) return;
  b.innerHTML=LAYERS.map(function(l){ return '<button type="button" class="u-lc'+(LAYON[l[0]]?" on":"")+'" data-ly="'+l[0]+'"><i>'+((window.SGLineKey&&window.SGIcon&&window.SGLineKey[l[0]])?window.SGIcon(window.SGLineKey[l[0]]):l[1])+'</i>'+esc(l[2])+'</button>'; }).join("");
  b.onclick=function(e){ var x=e.target.closest("[data-ly]"); if(!x) return; var id=x.getAttribute("data-ly");
    if(LAYON[id]){ if(Object.keys(LAYON).filter(function(k){ return LAYON[k]; }).length<=1){ toast("Gardez au moins un filtre"); return; } delete LAYON[id]; } else LAYON[id]=1;
    haptic(); renderLayers(); if(!ui.det) return; if(id==="_live"){ if(!LAYON._live&&ui.det.vsel){ ui.det.vsel=null; ui.det.vfol=false; drawVehRoute(); } drawTramLines(); vehTick(); liveCounters(true); fltBadge(); sheetHead(); renderSheet(); return; } if(id==="_stops") stopsOv(); ui.det.keys=null; loadDet(false); };
}

/* ══════════ TRAMS & BUS EN DIRECT sur la carte de la ville ══════════
   Aucune nouvelle requête : on lit en lecture seule l'état que l'app calcule déjà toutes les 15 s / 0,5 s
   (St.journeys = trajets temps réel CTS via le Worker existant, St.vpos = position lissée sur le tracé de SA ligne,
   St.tramLines = tracés officiels colorés). Même logique de suivi, mêmes marqueurs (mkVehHTML), même couleurs (lc). */
function appLive(){ return typeof St!=="undefined"&&St&&Array.isArray(St.journeys); }
function vehPos(j,now){ var p=St.vpos&&St.vpos.get(j.key); if(p) return p; try{ if(typeof vehTarget==="function"){ var t=vehTarget(j,now); if(t) return t.pos; } }catch(_){} return null; }
function vehCount(mode){ if(!appLive()) return null; var now=Date.now(), n=0, mv=0, ls={};
  St.journeys.forEach(function(j){ if(j.mode!==mode) return; var t=null; try{ t=typeof vehTarget==="function"?vehTarget(j,now):null; }catch(_){} if(!t&&!vehPos(j,now)) return; n++; if(t&&t.ps) mv++; ls[j.line]=1; });
  return {n:n,moving:mv,waiting:n-mv,lines:Object.keys(ls).sort(function(a,b){ return String(a).localeCompare(String(b),"fr",{numeric:true}); })}; }
/* état du service par mode, 100 % tiré du flux CTS déjà chargé par l'app (St.journeys, rafraîchi toutes les 15 s) :
   en circulation = course entre son 1er et son dernier arrêt · au départ = course annoncée pas encore partie
   reprise = 1er départ annoncé par la CTS quand plus rien ne circule (la CTS publie ses départs ~1 h 30 à l'avance) */
var JR0=null;
function feedKnown(){ if(!appLive()) return false; if(JR0===null) JR0=St.journeys; return St.journeys.length>0||St.journeys!==JR0; }
function svcState(mode){
  if(!appLive()) return null; var now=Date.now(), mv=0, wt=0, ls={}, first=null, fl="";
  St.journeys.forEach(function(j){ if(j.mode!==mode||!j.calls||!j.calls.length) return; var a=j.calls[0].t, z=j.calls[j.calls.length-1].t;
    if(a<=now&&now<z){ mv++; ls[j.line]=1; } else if(a>now){ wt++; if(first===null||a<first){ first=a; fl=j.line; } } });
  return {mv:mv,wt:wt,first:first,fl:fl,known:feedKnown(),err:!!St.vehErr,lines:Object.keys(ls).sort(function(a,b){ return String(a).localeCompare(String(b),"fr",{numeric:true}); })};
}
function vehCount(mode){ var c=svcState(mode); return c?{n:c.mv+c.wt,moving:c.mv,waiting:c.wt,lines:c.lines}:null; }
/* texte des compteurs : le grand chiffre = TOUS les véhicules visibles sur la carte (en route + au départ),
   comme ce que l'on voit à l'écran ; la ligne verte dit combien roulent vraiment */
function svcTxt(mode,c){ var tram=mode==="tram";
  if(!c||!c.known) return {big:"—",unit:tram?"trams":"bus",tag:c&&c.err?"FLUX CTS INDISPONIBLE":"CONNEXION",sub:c&&c.err?"Nouvel essai automatique":"Flux CTS en cours de chargement",st:"wait"};
  var tot=c.mv+c.wt;
  if(c.mv) return {big:String(tot),unit:tram?(tot>1?"trams":"tram"):"bus",tag:c.mv+" EN ROUTE",st:"on",
    sub:c.wt?(c.wt+" au départ"):(tram?(c.lines.length<=6?"Ligne"+(c.lines.length>1?"s ":" ")+c.lines.join(" "):c.lines.length+" lignes"):(c.lines.length>1?c.lines.length+" lignes":"Ligne "+c.lines[0]))};
  var sub=c.first?((c.first-Date.now()<60000)?"Départ imminent":"Reprise à "+hhm(c.first)):"Aucun départ annoncé";
  return {big:tram?"Tram":"Bus",unit:"",tag:"INDISPONIBLE",sub:sub,st:"off"};
}
function liveSub(){ var t=svcState("tram"), b=svcState("bus"); if(!t||!t.known) return t&&t.err?"Flux CTS momentanément indisponible":"Connexion au flux CTS…";
  function one(c,tram){ var tot=c.mv+c.wt; return c.mv?tot+(tram?" tram"+(tot>1?"s":""):" bus")+" dont "+c.mv+" en route":(tram?"Trams":"Bus")+" indisponibles"+(c.first?" · reprise à "+hhm(c.first):""); }
  return one(t,true)+" · "+one(b,false); }
/* compteurs trams / bus sous « Sur la carte · Liste par rue » */
function liveCounters(force){
  var D=ui.det, w=$("u-live2"); if(!w) return; var on=!!(D&&D.s.m==="multi"&&appLive()&&LAYON._live), was=w.classList.contains("on"); w.classList.toggle("on",on); if(!on) return;
  if(!was) live3dStart();
  if(!force&&Date.now()-(ui.lcT||0)<1500) return; ui.lcT=Date.now();
  ["tram","bus"].forEach(function(m){ var c=svcState(m), x=svcTxt(m,c), b=w.querySelector('[data-lv="'+m+'"]'); if(!b) return;
    var nb=b.querySelector(".u-lvn"), ue=b.querySelector(".u-lvu"), tg=b.querySelector(".u-lvg"), sb=b.querySelector(".u-lvs");
    if(nb&&nb.textContent!==x.big){ nb.textContent=x.big; nb.classList.remove("u-upd"); void nb.offsetWidth; nb.classList.add("u-upd"); }
    if(ue&&ue.textContent!==x.unit) ue.textContent=x.unit; if(tg&&tg.textContent!==x.tag) tg.textContent=x.tag; if(sb&&sb.textContent!==x.sub) sb.textContent=x.sub;
    b.setAttribute("data-st",x.st);
    b.setAttribute("aria-label",(m==="tram"?"Trams":"Bus")+" : "+(x.st==="on"?x.big+" sur la carte, "+x.tag.toLowerCase()+", "+x.sub:x.st==="off"?"indisponibles, "+x.sub:x.sub)+". Touchez pour les voir sur la carte.");
    if(L3) L3.off[m]=x.st!=="on"; });
}
/* ── accès rapide façon Uber : un geste = la carte n'affiche plus que cette catégorie (re-toucher pour tout réafficher) ── */
var QKC={"_pr":"#E7F6EE","frequentation-en-temps-reel-patinoire-iceberg":"#EAF2FB","_cams":"#FCEBEE","sirac_flux_trafic":"#FFF4E5","alertes-de-circulation":"#FFF4E5","prix-des-carburants-en-france-flux-instantane-v2":"#E8F0FE","frequentation-en-temps-reel-des-piscines":"#E6F4FB","amg_cycl_bnac":"#E7F6EE","_stops":"#EEF1F6","duree-dattente-aux-mairies-en-temps-reel":"#F3EEFA","occupation-parkings-temps-reel":"#E8F0FE","velhop_gbfs":"#E7F6EE","autopartage_gbfs":"#E9F7EC","deci_pei":"#FDECEC","equipement_sport":"#FFF1E6","point_apport_volontaire":"#E8F5E9","stationnement-velo":"#E6F6F4","patrimoine_arbore":"#EAF4EA"};
function quickHTML(){
  var D=ui.det; if(!D||D.s.m!=="multi") return "";
  var ls=LAYERS.filter(function(l){ return l[0]!=="_live"; });
  return '<div class="u-qkh"><b>Accès rapide</b><span>'+(D.solo?"Touchez à nouveau pour tout réafficher":"Touchez pour n'afficher que cela")+'</span></div><div class="u-qk" role="toolbar" aria-label="Accès rapide">'+
    (D.solo?'<button type="button" class="u-qb all" data-qk="_all"><i>✕</i><span><b>Tout afficher</b><small>retour</small></span></button>':'')+
    ls.map(function(l){ var on=D.solo===l[0], n=D.items.filter(function(o){ return o.ly===l[0]; }).length, vis=!!LAYON[l[0]];
      return '<button type="button" class="u-qb'+(on?" on":"")+(D.solo&&!on?" dim":"")+'" data-qk="'+l[0]+'" aria-pressed="'+on+'"><i class="u-qbi">'+icoHTML(l[0],l[1])+'</i><span><b>'+esc(l[2])+'</b><small>'+(vis&&n?n+" à proximité":(vis?(LYERR[l[0]]?"Indisponible":"Aucun ici"):"Afficher"))+'</small></span></button>'; }).join("")+'</div>';
}
function quickPick(id){
  var D=ui.det; if(!D) return; haptic();
  if(id==="_all"||D.solo===id){ LAYON=D.prevLay||{"_live":1,"_stops":1,"_cams":1,"duree-dattente-aux-mairies-en-temps-reel":1,"occupation-parkings-temps-reel":1,"velhop_gbfs":1}; D.solo=null; D.prevLay=null; toast("Toute la carte est réaffichée"); }
  else { if(!D.solo){ D.prevLay={}; for(var k in LAYON) D.prevLay[k]=LAYON[k]; } LAYON={}; LAYON[id]=1; D.solo=id; var l=LAYERS.filter(function(x){ return x[0]===id; })[0]; toast((l?l[1]+" "+l[2]:"")+" · rien d'autre sur la carte"); }
  D.vsel=null; D.vfol=false; renderLayers(); drawTramLines(); drawVehRoute(); vehTick(); liveCounters(true); fltBadge(); stopsOv();
  D.keys=null; D.ext.all=1; D.fitNext=true; D.view="card"; setSegUI("card"); unfitSel(); if(SH.cur!=="mid") snap("mid"); loadDet(false);
}

/* compteurs : un toucher cadre la carte sur tous les trams (ou tous les bus) en ligne */
function fitVeh(mode){
  var D=ui.det; if(!D||!ui.map||!appLive()) return; var now=Date.now(), pts=[], c=svcState(mode)||{mv:0,wt:0}, tram=mode==="tram";
  St.journeys.forEach(function(j){ if(j.mode!==mode) return; var p=vehPos(j,now); if(p) pts.push(snapFb(j,p)); });
  if(!c.mv){ toast((tram?"Tram indisponible":"Bus indisponible")+(c.first?" · reprise à "+hhm(c.first)+" (ligne "+c.fl+")":" · aucun départ annoncé pour l'instant")); }
  if(!pts.length) return;
  if(!LAYON._live){ LAYON._live=1; renderLayers(); drawTramLines(); fltBadge(); }
  haptic(); var vis=sheetVisible();
  try{ ui.map.fitBounds(L.latLngBounds(pts),{paddingTopLeft:[40,150],paddingBottomRight:[40,vis+30],maxZoom:15,animate:true}); }catch(_){}
  if(c.mv) toast(c.mv+(tram?" tram"+(c.mv>1?"s":""):" bus")+" en route"+(c.wt?" · "+c.wt+" au départ (estompé"+(c.wt>1?"s":"")+" sur la carte)":""));
}
/* mini-scènes 3D des compteurs (three.js r128, la même bibliothèque que l'accueil de l'app) :
   un seul contexte WebGL pour les deux cartes, 30 i/s max, en pause dès que la carte n'est plus à l'écran */
var L3=null;
function live3dStart(){
  var w=$("u-live2"); if(!w||!w.classList.contains("on")||PR.calm) return;
  if(window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var go=function(){ if(!L3){ try{ L3=mk3d(window.THREE); }catch(e){ L3=null; } } if(!L3) return; w.classList.add("d3"); liveCounters(true); if(!L3.run){ L3.run=true; loop(); } };
  function loop(){ if(!L3||!L3.run) return; var w2=$("u-live2"); if(!ui.det||!w2||!w2.classList.contains("on")){ L3.run=false; return; } if(!document.hidden) L3.frame(); L3.raf=requestAnimationFrame(loop); }
  if(window.THREE) go();
  else if(!ui.t3){ ui.t3=1; var sc=document.createElement("script"); sc.src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"; sc.onload=function(){ ui.t3=2; go(); }; sc.onerror=function(){ ui.t3=0; }; document.head.appendChild(sc); }
}
function live3dStop(){ if(L3){ L3.run=false; try{ cancelAnimationFrame(L3.raf); }catch(_){} } }
function mk3d(T){
  if(!T||!T.WebGLRenderer) return null;
  var ca=document.querySelector('#u-live2 [data-lv="tram"] canvas'), cb=document.querySelector('#u-live2 [data-lv="bus"] canvas'); if(!ca||!cb) return null;
  var S=ca.width, rd=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true,powerPreference:"low-power"}); rd.setPixelRatio(1); rd.setSize(S,S,false); rd.setClearColor(0x000000,0);
  var M=function(c,r,m,e){ var o={color:c,roughness:r==null?.4:r,metalness:m==null?.1:m}; if(e!=null){ o.emissive=e; o.emissiveIntensity=1; } return new T.MeshStandardMaterial(o); };
  function box(g,mat,w,h,d,x,y,z){ var m=new T.Mesh(new T.BoxGeometry(w,h,d),mat); m.position.set(x,y,z); g.add(m); return m; }
  function halfCyl(g,mat,r,h,x,y,front,sx){ var m=new T.Mesh(new T.CylinderGeometry(r,r,h,22,1,false,0,Math.PI),mat); m.rotation.y=front?0:Math.PI; m.scale.set(1,1,1); m.scale.x=1; m.position.set(x,y,0); m.scale.set(sx,1,1); g.add(m); return m; }
  function vehicle(kind){
    var g=new T.Group(), win=M(0x0D1015,.1,.6), red=M(0xE2001A,.35,.15), dark=M(0x1B1D21,.65,.3), lite=M(0xFFFFFF,.3,0,0xFFF4D6), led=M(0x1A1205,.4,0,0xFFB020), lights=[];
    if(kind==="tram"){ var body=M(0xECECEE,.28,.32), roof=M(0xF8F8F9,.5,.05);
      [-0.93,0,0.93].forEach(function(x){ box(g,body,.9,.36,.42,x,.3,0); box(g,win,.8,.15,.426,x,.37,0); box(g,red,.9,.03,.428,x,.17,0); box(g,roof,.64,.05,.3,x,.51,0); box(g,dark,.34,.08,.3,x,.09,0); });
      [-0.465,0.465].forEach(function(x){ box(g,dark,.03,.3,.4,x,.3,0); });
      [1,-1].forEach(function(sg){ var c=halfCyl(g,body,.21,.36,sg*1.38,.3,sg>0,.55); c.rotation.y=sg>0?Math.PI/2:-Math.PI/2; c.scale.set(1,1,.55);
        var w=halfCyl(g,win,.214,.15,sg*1.38,.37,sg>0,.55); w.rotation.y=c.rotation.y; w.scale.set(1,1,.56);
        var st=halfCyl(g,red,.216,.03,sg*1.38,.17,sg>0,.55); st.rotation.y=c.rotation.y; st.scale.set(1,1,.57);
        if(sg>0){ var hl=box(g,lite,.02,.03,.06,1.497,.22,.11); var hr=box(g,lite,.02,.03,.06,1.497,.22,-.11); lights.push(hl,hr); box(g,led,.02,.04,.2,1.47,.465,0); } });
      var p1=box(g,dark,.025,.22,.025,0,.62,0); p1.rotation.z=.6; var p2=box(g,dark,.025,.2,.025,.09,.71,0); p2.rotation.z=-.7; box(g,dark,.03,.012,.3,.15,.79,0); }
    else { var bb=M(0xF3F3F4,.3,.2), roof2=M(0xDCDCDE,.5,.05);
      box(g,bb,2.1,.5,.46,0,.36,0); box(g,win,1.86,.17,.466,-.06,.47,0); box(g,win,.02,.33,.4,1.051,.43,0); box(g,red,2.11,.04,.47,0,.21,0);
      box(g,roof2,1.15,.08,.32,-.28,.65,0); box(g,led,.02,.06,.3,1.052,.6,0); box(g,dark,.03,.07,.46,1.05,.14,0);
      lights.push(box(g,lite,.02,.035,.07,1.053,.2,.16),box(g,lite,.02,.035,.07,1.053,.2,-.16));
      [-.68,.64].forEach(function(x){ [-.235,.235].forEach(function(z){ var wh=new T.Mesh(new T.CylinderGeometry(.12,.12,.07,18),dark); wh.rotation.x=Math.PI/2; wh.position.set(x,.12,z); g.add(wh); }); }); }
    g.userData.lights=lights; return g;
  }
  function scene(kind){
    var sc=new T.Scene(), cam=new T.PerspectiveCamera(30,1,.1,40); cam.position.set(0,1.25,3.3); cam.lookAt(0,.2,0);
    sc.fog=new T.Fog(0x15171B,3.3,6.4);
    var hl=new T.HemisphereLight(0xffffff,0x30333a,1.0); sc.add(hl); var d=new T.DirectionalLight(0xffffff,.95); d.position.set(2.2,4.5,3.2); sc.add(d);
    var rim=new T.DirectionalLight(0xffd6dc,.45); rim.position.set(-3,2.2,-2.6); sc.add(rim);
    var rig=new T.Group(); sc.add(rig); var track=new T.Group(); rig.add(track); var mov=[], sp;
    if(kind==="tram"){ var bed=M(0x2B2E34,.95,0); box(track,bed,14,.01,.7,0,.002,0); var rail=M(0xC2C5CA,.3,.8);
      [-.16,.16].forEach(function(z){ box(track,rail,14,.028,.028,0,.02,z); }); sp=.32; for(var k=-22;k<=22;k++) mov.push(box(track,M(0x45494F,.9,0),.07,.012,.5,k*sp,.008,0)); }
    else { box(track,M(0x34373D,.95,0),14,.01,1.1,0,.002,0); sp=.7; for(var i=-10;i<=10;i++) mov.push(box(track,M(0xE6E6E8,.8,0),.34,.012,.035,i*sp,.009,.32)); box(track,M(0x8C8F95,.8,0),14,.012,.03,0,.009,-.52); }
    var v=vehicle(kind); v.scale.setScalar(kind==="tram"?.56:.68); v.position.x=kind==="tram"?-.04:-.02; rig.add(v);
    rig.rotation.y=kind==="tram"?-.8:-.72;
    return {sc:sc,cam:cam,rig:rig,v:v,hl:hl,mov:mov,sp:sp,off:0,y0:rig.rotation.y};
  }
  var A=scene("tram"), B=scene("bus"), last=0, off={tram:false,bus:false};
  function paint(o,cv,dt,t,isOff){
    if(!isOff){ o.off=(o.off+dt*(o===A?1.15:.95))%o.sp; }
    for(var i=0;i<o.mov.length;i++){ var m=o.mov[i]; if(m.userData.x0==null) m.userData.x0=m.position.x; m.position.x=m.userData.x0-o.off; }
    o.rig.rotation.y=o.y0+(isOff?0:Math.sin(t*.55)*.05); o.v.position.y=isOff?0:Math.sin(t*6.5)*.004; o.hl.intensity=isOff?.55:1.0;
    var L2=o.v.userData.lights; for(var k=0;k<L2.length;k++) L2[k].material.emissiveIntensity=isOff?0:1;
    rd.render(o.sc,o.cam); var c=cv.getContext("2d"); c.clearRect(0,0,cv.width,cv.height); c.drawImage(rd.domElement,0,0,cv.width,cv.height);
  }
  return {off:off,frame:function(){ var now=performance.now(); if(now-last<33) return; var dt=last?Math.min(.1,(now-last)/1000):0; last=now; var t=now/1000; paint(A,ca,dt,t,off.tram); paint(B,cb,dt,t,off.bus); }};
}

/* ── filtre de la carte : bouton rond + liste complète de ce qui peut s'afficher ── */
function fltBadge(){ var n=Object.keys(LAYON).length, b=$("u-dfltn"); if(b) b.textContent=n; var f=$("u-dflt"); if(f) f.setAttribute("aria-label","Filtrer la carte · "+n+" type"+(n>1?"s":"")+" affiché"+(n>1?"s":"")); }
function fltRow(l){ var D=ui.det, on=!!LAYON[l[0]], sub="";
  if(l[0]==="_live") sub=liveSub();
  else if(D){ var a=D.items.filter(function(o){ return o.ly===l[0]; }); sub=on?(a.length?layerSum(l[0],a):(LYERR[l[0]]?"Service momentanément indisponible":"Aucun à proximité")):"Touchez pour afficher"; }
  return '<button type="button" class="u-fr'+(on?" on":"")+'" data-fl="'+l[0]+'" role="switch" aria-checked="'+on+'"><i>'+l[1]+'</i><span><b>'+esc(l[2])+'</b><small>'+esc(sub)+'</small></span><em class="s-sw'+(on?" on":"")+'"></em></button>'; }
function openFilters(){
  var D=ui.det; if(!D) return; haptic();
  var multi=D.s.m==="multi";
  if(!multi){ /* carte d'un seul service : on rappelle les options de tri / filtre de la liste */ closeDet(); return; }
  $("u-as").innerHTML='<div class="u-grab"></div><h5>Que voulez-vous voir sur la carte ?</h5><p>Touchez pour afficher ou masquer · tout se met à jour en direct</p>'+
    '<div class="u-fq"><button type="button" data-fq="all">Tout afficher</button><button type="button" data-fq="live">Trams & bus seuls</button><button type="button" data-fq="def">Par défaut</button></div>'+
    '<div class="u-frs">'+LAYERS.map(fltRow).join("")+'</div><button type="button" class="u-btn dark u-fgo" data-fq="close">'+IC.map+' Voir la carte</button>';
  ui.as=true; $("u-asc").classList.add("on","flt");
  $("u-as").onclick=function(e){ var b=e.target.closest("[data-fl],[data-fq]"); if(!b) return; var reload=false;
    if(b.hasAttribute("data-fl")){ var id=b.getAttribute("data-fl"); if(LAYON[id]){ if(Object.keys(LAYON).length<=1){ toast("Gardez au moins un type de lieu"); return; } delete LAYON[id]; } else LAYON[id]=1; reload=id!=="_live"; }
    else { var q=b.getAttribute("data-fq"); if(q==="close"){ closeAs(); return; }
      if(q==="all"){ LAYERS.forEach(function(l){ LAYON[l[0]]=1; }); reload=true; }
      if(q==="live"){ LAYON={"_live":1,"_stops":1}; reload=true; }
      if(q==="def"){ LAYON={"_live":1,"_stops":1,"_cams":1,"duree-dattente-aux-mairies-en-temps-reel":1,"occupation-parkings-temps-reel":1,"velhop_gbfs":1}; reload=true; } }
    if(ui.det){ ui.det.solo=null; ui.det.prevLay=null; }
    haptic(); PR.layers=Object.keys(LAYON); savePrefs(); renderLayers(); if(ui.det&&!LAYON._live&&ui.det.vsel){ ui.det.vsel=null; ui.det.vfol=false; drawVehRoute(); } drawTramLines(); vehTick(); liveCounters(true); fltBadge(); stopsOv(); if(ui.det&&!reload) renderSheet();
    if(reload&&ui.det){ ui.det.keys=null; loadDet(false); }
    var rs=$("u-as").querySelector(".u-frs"); if(rs) rs.innerHTML=LAYERS.map(fltRow).join(""); };
}
function vehHTML(j){ var col=lineCol(j.line,j.mode); try{ if(typeof mkVehHTML==="function") return mkVehHTML(j.line,j.mode,col); }catch(_){} return '<div class="u-vfb'+(j.mode==="tram"?" tram":"")+'" style="background:'+col+'">'+esc(j.line)+'</div>'; }
/* tracés officiels chargés par l'app (data.strasbourg.eu · lignes_tram) ; si l'app n'a pas pu les charger,
   secours en direct sur les voies réelles d'OpenStreetMap (relations « route=tram » du réseau CTS) */
var TRAMFB=null;
function tramLinesNow(){ if(appLive()&&St.tramLines&&St.tramLines.length) return {src:"app",lines:St.tramLines}; if(TRAMFB&&TRAMFB.lines&&TRAMFB.lines.length) return {src:"osm",lines:TRAMFB.lines}; return {src:"",lines:[]}; }
function ovpLines(q){
  var one=function(u){ var ctl=(typeof AbortController!=="undefined")?new AbortController():null, tm=setTimeout(function(){ try{ ctl&&ctl.abort(); }catch(_){} },9000);
    return fetch(u,{method:"POST",body:"data="+encodeURIComponent(q),headers:{"Content-Type":"application/x-www-form-urlencoded"},signal:ctl?ctl.signal:undefined}).then(function(r){ clearTimeout(tm); if(!r.ok) throw new Error("HTTP "+r.status); return r.json(); },function(e){ clearTimeout(tm); throw e; }); };
  return one("https://overpass-api.de/api/interpreter");
}
function chainWays(ways){ /* assemble les voies successives d'une ligne en tracés continus */
  var out=[], cur=null, eq=function(a,b){ return a[0]===b[0]&&a[1]===b[1]; };
  ways.forEach(function(co){ if(co.length<2) return; if(!cur){ cur=co.slice(); return; }
    if(eq(cur[cur.length-1],co[0])) cur=cur.concat(co.slice(1)); else if(eq(cur[cur.length-1],co[co.length-1])) cur=cur.concat(co.slice().reverse().slice(1));
    else if(eq(cur[0],co[co.length-1])) cur=co.concat(cur.slice(1)); else if(eq(cur[0],co[0])) cur=co.slice().reverse().concat(cur.slice(1));
    else { out.push(cur); cur=co.slice(); } });
  if(cur) out.push(cur); return out;
}
function loadTramFallback(){
  if(TRAMFB) return TRAMFB.p;
  TRAMFB={lines:[],p:null};
  var q='[out:json][timeout:25];relation["route"="tram"]["network"~"Strasbourg|CTS",i](48.45,7.55,48.70,7.95);out geom;';
  TRAMFB.p=ovpLines(q).then(function(d){
    var seen={}, lines=[];
    (d.elements||[]).forEach(function(r){ var t=r.tags||{}, ref=String(t.ref||"").trim().toUpperCase(); if(!/^[A-F]$/.test(ref)||seen[ref]) return; seen[ref]=1;
      var ws=(r.members||[]).filter(function(m){ return m.type==="way"&&(!m.role||m.role==="forward"||m.role==="backward")&&m.geometry; }).map(function(m){ return m.geometry.map(function(g){ return [g.lat,g.lon]; }); });
      chainWays(ws).forEach(function(ll){ lines.push({ll:ll,color:lineCol(ref,"tram"),ref:ref}); }); });
    if(!lines.length) throw new Error("vide");
    TRAMFB.lines=lines; return lines;
  }).catch(function(){
    /* second secours : les mêmes relations OSM lues directement (une par ligne) */
    var REL={A:146067,B:163585,C:163589,D:146068,E:163591,F:1416967};
    return Promise.all(Object.keys(REL).map(function(ref){
      return getJSON("https://api.openstreetmap.org/api/0.6/relation/"+REL[ref]+"/full.json",20000).then(function(d){
        var nodes={}, ways={}, rel=null; (d.elements||[]).forEach(function(e){ if(e.type==="node") nodes[e.id]=[e.lat,e.lon]; else if(e.type==="way") ways[e.id]=e; else if(e.type==="relation"&&e.id===REL[ref]) rel=e; });
        if(!rel) return [];
        var ws=(rel.members||[]).filter(function(m){ var w=ways[m.ref]; return m.type==="way"&&w&&(!m.role||m.role==="forward"||m.role==="backward")&&/tram|rail/.test((w.tags||{}).railway||""); })
          .map(function(m){ return ways[m.ref].nodes.map(function(n){ return nodes[n]; }).filter(Boolean); });
        return chainWays(ws).map(function(ll){ return {ll:ll,color:lineCol(ref,"tram"),ref:ref}; });
      }).catch(function(){ return []; });
    })).then(function(arrs){ var all=[]; arrs.forEach(function(a2){ all=all.concat(a2); }); TRAMFB.lines=all; return all; });
  });
  return TRAMFB.p;
}
/* lettre de ligne d'un tracé de l'app : déduite de sa couleur officielle (même table que l'app) */
function refOfLine(t){ if(t.ref) return t.ref; var c=String(t.color||"").toUpperCase(); var L2=["A","B","C","D","E","F"]; for(var i=0;i<L2.length;i++){ if(lineCol(L2[i],"tram").toUpperCase()===c) return L2[i]; } return ""; }
function drawTramLines(){
  var D=ui.det; if(!D||!D.tl) return; D.tl.clearLayers();
  var T=tramLinesNow(); D.tlN=T.lines.length+":"+T.src+":"+(D.vsel||"")+":"+(LAYON._live?1:0);
  if(!LAYON._live&&!LAYON._stops){ return; }
  if(!T.lines.length){ if(appLive()&&!TRAMFB&&(Date.now()-(ui.detT0||0))>6000) loadTramFallback().then(function(){ if(ui.det===D) drawTramLines(); }); return; }
  var hl=null; if(D.vsel&&appLive()&&St.jmap){ var j=St.jmap.get(D.vsel); if(j&&j.mode==="tram") hl=String(j.line||"").trim().toUpperCase(); }
  T.lines.forEach(function(t){ L.polyline(t.ll,{color:"#fff",weight:hl&&refOfLine(t)===hl?11:8,opacity:.9,interactive:false,lineCap:"round",lineJoin:"round"}).addTo(D.tl); });
  T.lines.forEach(function(t){ var on=hl&&refOfLine(t)===hl; L.polyline(t.ll,{color:t.color,weight:on?7:4.5,opacity:hl&&!on?.35:.95,interactive:false,lineCap:"round",lineJoin:"round"}).addTo(D.tl); });
}
/* secours uniquement : si l'app n'a aucun tracé (jeu officiel indisponible), on cale le tram sur la voie réelle la plus proche de SA ligne */
function snapFb(j,p){
  if(j.mode!=="tram"||!TRAMFB||!TRAMFB.lines.length||(appLive()&&St.tramLines&&St.tramLines.length)) return p;
  var ref=String(j.line||"").trim().toUpperCase(), best=null, bd=1e18, cl=Math.cos(p[0]*Math.PI/180);
  TRAMFB.lines.forEach(function(t){ if(t.ref!==ref) return; var ll=t.ll; for(var i=0;i<ll.length-1;i++){ var a=ll[i], b=ll[i+1];
    var ax=(a[1]-p[1])*cl, ay=a[0]-p[0], bx=(b[1]-p[1])*cl, by=b[0]-p[0], dx=bx-ax, dy=by-ay, L2=dx*dx+dy*dy, u=L2?-(ax*dx+ay*dy)/L2:0; u=u<0?0:u>1?1:u;
    var qx=ax+u*dx, qy=ay+u*dy, d=qx*qx+qy*qy; if(d<bd){ bd=d; best=[a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u]; } } });
  return best&&Math.sqrt(bd)*111320<150?best:p;
}
/* ── arrêts bus & tram : comme la carte de l'app (tous les arrêts de la zone visible, tram blanc cerclé rouge, bus foncé) ── */
function isTramStop(q){ return !!q.tram||(q.lines||[]).some(function(l){ return /^[A-F]$/i.test(lineLbl(l)); }); }
function sibQ(q){ var k=q.logical||q.name, o=[]; try{ if(St&&St.quays) St.quays.forEach(function(x){ if(x.ref!==q.ref&&(x.logical||x.name)===k&&o.length<5) o.push(x.ref); }); }catch(_){} return o; }
function stopItem(q){ var ls=(q.lines||[]).map(lineLbl).filter(function(v,i,a){ return v&&a.indexOf(v)===i; }), c=ui.det&&ui.det.center||CENTER, uNear=(ui.near&&POS)?POS:null, g={lat:+q.lat,lon:+(q.lng!=null?q.lng:q.lon)};
  return {g:g,t:tc(q.name),stop:q.ref,stopAlt:[q.logical,q.code].filter(function(x){ return x&&x!==q.ref; }),stopSib:sibQ(q),stopName:tc(q.name),lines:ls,tram:isTramStop(q),lv:"",vh:"🚏",lbl:"",kv:ls.length?[["Lignes desservies",ls.join(", ")]]:[],km:uNear?distKm(uNear,g):null,dc:distKm(c,g),key:"_stops|st|"+q.ref,city:"",street:"",num:"",ly:"_stops",le:"🚏",lyn:"Arrêts bus & tram"}; }
function stopsOv(){
  var D=ui.det; if(!D||!D.so||!ui.map) return; D.so.clearLayers();
  if(!LAYON._stops||!appLive()) return;
  var src=(St.quays&&St.quays.size)?St.quays:St.stops; if(!src||!src.size) return;
  var z=ui.map.getZoom(), b=ui.map.getBounds().pad(.3), r=z<=11?1.8:z<=12?2.4:z<=13?3:z<=14?4:5, cur=D.items[D.sel], selRef=cur&&cur.stop&&!D.vsel?cur.stop:null;
  src.forEach(function(q){ var la=+q.lat, lo=+(q.lng!=null?q.lng:q.lon); if(!isFinite(la)||!isFinite(lo)||!b.contains([la,lo])) return;
    var tr=isTramStop(q), on=q.ref===selRef;
    if(!on&&!tr&&z<=12) return;   /* vue d'ensemble : seulement les stations de tram (carte lisible) */
    var m=L.circleMarker([la,lo],on?{renderer:D.cv,radius:r+6,color:"#fff",weight:3,fillColor:"#C8102E",fillOpacity:1}:{renderer:D.cv,radius:tr?r+2.2:(z<=13?r-.4:r),color:"#E2001A",weight:tr?2.4:(z<=13?1.2:1.6),opacity:tr||z>13?1:.75,fillColor:tr?"#ffffff":"#0B0B0C",fillOpacity:.97});
    m.on("click",function(ev){ if(ev&&ev.originalEvent) L.DomEvent.stop(ev); pickStop(q); }); D.so.addLayer(m); });
}
function pickStop(q){
  var D=ui.det; if(!D) return; var k=-1; D.items.forEach(function(o,i){ if(o.stop===q.ref) k=i; });
  if(k<0){ D.items.push(stopItem(q)); k=D.items.length-1; }
  select(k,true);
}
/* surbrillance du trajet du véhicule suivi : sa ligne (tracé officiel bus) et ses prochains arrêts sur la carte */
function drawVehRoute(){
  var D=ui.det; if(!D||!D.hl) return; D.hl.clearLayers(); if(!D.vsel||!appLive()||!St.jmap) return;
  var j=St.jmap.get(D.vsel); if(!j) return; var col=lineCol(j.line,j.mode), now=Date.now();
  if(j.mode==="bus"&&typeof ownPolys==="function"){ try{ var ps=ownPolys(j)||[]; ps.forEach(function(P){ L.polyline(P.ll,{color:"#fff",weight:10,opacity:.9,interactive:false,lineCap:"round",lineJoin:"round"}).addTo(D.hl); });
    ps.forEach(function(P){ L.polyline(P.ll,{color:col,weight:6,opacity:.95,interactive:false,lineCap:"round",lineJoin:"round"}).addTo(D.hl); }); }catch(_){} }
  (j.calls||[]).filter(function(c){ return c.t>=now-20000; }).slice(0,12).forEach(function(c,i){
    L.circleMarker([c.lat,c.lng],{radius:i===0?7:5,color:col,weight:3,fillColor:"#fff",fillOpacity:1,interactive:false}).addTo(D.hl); });
}
function vehInit(){
  var D=ui.det; if(!D||!ui.map||D.s.m!=="multi") return;
  D.cv=L.canvas({padding:.3,tolerance:14});   /* v15 : zone de toucher élargie autour des petits points d'arrêt (doigt ≠ souris) */ D.tl=L.layerGroup().addTo(ui.map); D.hl=L.layerGroup().addTo(ui.map); D.so=L.layerGroup().addTo(ui.map); D.vl=L.layerGroup().addTo(ui.map); D.vm=new Map(); ui.detT0=Date.now();
  stopsOv(); ui.map.on("moveend",function(){ if(ui.det===D) stopsOv(); });
  drawTramLines(); vehTick(); liveCounters(true); fltBadge(); live3dStart();
  var tip=$("u-fltip"); if(tip&&!ui.tipShown){ ui.tipShown=true; tip.classList.add("on"); setTimeout(function(){ tip.classList.remove("on"); },3800); }
  clearInterval(ui.vt); ui.vt=setInterval(vehTick,500);
}
function vehTick(){
  var D=ui.det; if(!D||!D.vm||!ui.map||!appLive()) return; if(document.hidden) return;
  var now=Date.now(), seen={}, b; try{ b=ui.map.getBounds().pad(.25); }catch(_){ return; }
  var sT=!!LAYON._live, sB=!!LAYON._live, T=tramLinesNow();
  var sTL=sT||!!LAYON._stops;
  if(sTL&&(T.lines.length+":"+T.src+":"+(D.vsel||"")+":"+(sT?1:0))!==D.tlN) drawTramLines();
  if(sTL&&!T.lines.length&&!TRAMFB&&Date.now()-(ui.detT0||0)>6000) loadTramFallback().then(function(){ if(ui.det===D) drawTramLines(); });
  St.journeys.forEach(function(j){
    if(j.mode==="tram"?!sT:!sB) return;
    var p=vehPos(j,now); if(!p) return; p=snapFb(j,p);
    if(!b.contains(p)&&D.vsel!==j.key) return;
    seen[j.key]=1; var m=D.vm.get(j.key);
    if(!m){ var tram=j.mode==="tram";
      m=L.marker(p,{icon:L.divIcon({className:"vwrap u-vw"+(D.vsel===j.key?" u-vsel":""),html:vehHTML(j),iconSize:tram?[34,26]:[40,42],iconAnchor:tram?[17,13]:[20,34]}),zIndexOffset:tram?800:700,riseOnHover:true}).addTo(D.vl);
      m._k=j.key; m.on("click",function(ev){ if(ev&&ev.originalEvent) L.DomEvent.stop(ev); selVeh(this._k); }); D.vm.set(j.key,m); }
    else m.setLatLng(p);
    var wt=!!(j.calls&&j.calls.length&&j.calls[0].t>now); if(m._w!==wt){ m._w=wt; var me=m.getElement&&m.getElement(); if(me) me.classList.toggle("u-vwt",wt); else m._w=null; }
    m.setZIndexOffset(D.vsel===j.key?3000:(wt?(j.mode==="tram"?500:400):(j.mode==="tram"?800:700)));
  });
  D.vm.forEach(function(m,k){ if(!seen[k]){ D.vl.removeLayer(m); D.vm.delete(k); } });
  liveCounters(false);
  if(D.vsel){ var mm=D.vm.get(D.vsel);
    if(mm){ var el=mm.getElement&&mm.getElement(); if(el) el.classList.add("u-vsel"); if(D.vfol){ var ll=mm.getLatLng(); centerOn(ll.lat,ll.lng,null,true); } }
    if(now-(D.vlast||0)>5000){ D.vlast=now; if(D.view==="card") renderSheet(); drawVehRoute(); } }
}
function selVeh(k){
  var D=ui.det; if(!D) return; D.vsel=k; D.vfol=false; D.vlast=Date.now(); haptic();
  D.vm.forEach(function(m,kk){ var el=m.getElement&&m.getElement(); if(el) el.classList.toggle("u-vsel",kk===k); });
  if(D.view!=="card"){ D.view="card"; setSegUI("card"); }
  if(SH.cur==="exp"||SH.cur==="low") snap("mid");
  renderSheet(); fitSel(); drawTramLines(); drawVehRoute(); var m=D.vm.get(k); if(m){ var ll=m.getLatLng(); centerOn(ll.lat,ll.lng,Math.max(ui.map.getZoom(),15),true); }
}
function hhm(t){ var d=new Date(t); return ("0"+d.getHours()).slice(-2)+":"+("0"+d.getMinutes()).slice(-2); }
/* v13 · mini-historique : arrêts déjà desservis (horaires temps réel passés de la course, sinon ceux vus passer depuis l'ouverture) + arrivée au terminus */
var VH={};
function vehHist(j,ns,now,col){
  var k=j.key||j.vref||j.line, h=VH[k]||(VH[k]={last:null,list:[]});
  if(ns&&ns.name&&h.last&&h.last.name!==ns.name&&!h.list.some(function(x){ return x.name===h.last.name; })) h.list.push({name:h.last.name,t:h.last.t}); if(ns&&ns.name) h.last={name:ns.name,t:ns.t};
  var past=(j.calls||[]).filter(function(c){ return c.t<now-20000&&c.name; }).map(function(c){ return {name:c.name,t:c.t}; });
  if(!past.length) past=h.list.slice();
  past=past.slice(-3);
  var all=(j.calls||[]), last=all.length?all[all.length-1]:null, left=all.filter(function(c){ return c.t>=now-20000; }).length;
  var done=past.length&&(j.calls||[]).some(function(c){ return c.t<now-20000; })?(all.length-left):null;
  var pr=done!=null&&all.length?Math.round(done/all.length*100):null;
  return (past.length?'<div class="u-vhist" style="--lc:'+col+'"><small>Déjà desservi</small>'+past.map(function(c){ return '<div class="u-vh"><i></i><span>'+esc(tc(c.name))+'</span><em>'+hhm(c.t)+'</em></div>'; }).join("")+'</div>':'')+
    (last&&left?'<div class="u-vend"><div><small>Terminus</small><b>'+esc(tc(last.name||j.term||j.dest||""))+'</b></div><em>'+hhm(last.t)+'<small>'+left+' arrêt'+(left>1?"s":"")+'</small></em></div>'+
      (pr!=null?'<div class="u-vprog" style="--lc:'+col+'"><i style="width:'+pr+'%"></i></div>':''):'');
}
function vehCard(){
  var D=ui.det, j=appLive()&&St.jmap?St.jmap.get(D.vsel):null;
  if(!j) return '<div class="u-err"><b>Ce véhicule a terminé son trajet.</b><br>Touchez un autre tram ou bus sur la carte.</div>';
  var now=Date.now(), t=null; try{ t=typeof vehTarget==="function"?vehTarget(j,now):null; }catch(_){}
  var ns=t&&t.ns, col=lineCol(j.line,j.mode), tram=j.mode==="tram", mins=ns?Math.max(0,Math.round((ns.t-now)/60000)):null, dly=(ns&&ns.at)?Math.round((ns.t-ns.at)/60000):null;
  var nx=(j.calls||[]).filter(function(c){ return c.t>=now-20000; }).slice(0,6);
  var dep=!!(t&&t.ps), c0=(j.calls||[])[0];
  var st=!dep&&ns?"Départ prévu à "+hhm(ns.t):(dly==null?"Horaires en direct":(dly<=0?"À l'heure":"+"+dly+" min de retard"));
  return '<div class="u-sel u-veh"><small class="u-lyn">'+(tram?"🚊 Tram":"🚌 Bus")+(dep?" en circulation":" au départ")+'</small>'+
    '<div class="u-selt"><div class="u-vbadge'+(tram?" tram":"")+'" style="--lc:'+col+'">'+esc(j.line||"?")+'</div><div style="min-width:0;flex:1"><b>'+(tram?"Tram ":"Bus ")+esc(j.line)+' → '+esc(tc(j.dest||""))+'</b><span class="u-vst '+(dly!=null&&dly>0?"late":"ok")+'"><i class="u-dot"></i>'+st+'</span></div></div>'+
    (ns?'<div class="u-vnext"><div><small>'+(dep?"Prochain arrêt":"Premier arrêt")+'</small><b>'+esc(tc(ns.name||""))+'</b></div><em>'+(mins<=0?"À l'approche":mins+" min")+'</em></div>':'')+
    vehHist(j,ns,now,col)+
    (nx.length?'<div class="u-vstops" style="--lc:'+col+'">'+nx.map(function(c,i){ var m2=Math.max(0,Math.round((c.t-now)/60000)); return '<div class="u-vs'+(i===0?" first":"")+'"><i></i><span>'+esc(tc(c.name||""))+'</span><em>'+hhm(c.t)+(m2<=60?' · '+(m2<=0?"maint.":m2+" min"):'')+'</em></div>'; }).join("")+'</div>':'')+
    (function(){ var kv=[["Ligne",(tram?"Tram ":"Bus ")+(j.line||"?")],["Direction",tc(j.dirName||j.dest||"")],["Départ de la course",tc(j.origin||"")],["Terminus",tc(j.term||"")],
        ["Ponctualité",dly==null?"—":(dly<=0?"À l'heure":"+"+dly+" min")],["Suivi temps réel",j.monitored==="false"?"Non (horaires)":"Oui"],["N° de véhicule",j.vref?String(j.vref).replace(/^.*:/,""):""],["Exploitant",j.oper?String(j.oper).replace(/^.*:/,""):"CTS"]]
        .filter(function(x){ return x[1]&&x[1]!=="—"||x[0]==="Ponctualité"; });
      return '<div class="u-kv u-vkv">'+kv.map(function(x){ return '<div><u>'+esc(x[0])+'</u><em>'+esc(x[1])+'</em></div>'; }).join("")+'</div>'; })()+
    '<div class="u-vmeta">Position calculée en direct à partir des horaires temps réel CTS'+(tram?', calée sur les rails':', calée sur le tracé de la ligne')+'.</div>'+
    '<div class="u-sela"><button type="button" class="u-btn dark" data-a="vfollow">'+IC.nav+' '+(D.vfol?"Arrêter le suivi":"Suivre en direct")+'</button><button type="button" class="u-btn" data-a="vclose">Fermer</button></div></div>';
}

/* ══════════ CARTES & MARQUEURS ══════════ */
var COL2={ok:"#0F9D58",warn:"#D97706",bad:"#C8102E","":"#0B0B0C"};
function tiles(m){
  /* même fond de carte que l'app (sans clé) ; le rendu neutre façon Uber / mode sombre est fait en CSS (filtre), aucune donnée modifiée */
  L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}",{maxZoom:20,maxNativeZoom:19}).addTo(m);
}
function pinIcon(color,label,on,delay,noanim,emoji){
  return L.divIcon({className:"u-dv",iconSize:[22,22],iconAnchor:[11,11],
    html:'<div class="u-pin'+(emoji?" e":"")+(on?" on":"")+(noanim?" noanim":"")+'" style="--c:'+color+';--d:'+(delay||0)+'ms"><i>'+(emoji||"")+'</i>'+(label?'<b>'+esc(label)+'</b>':'')+'</div>'});
}

/* ══════════ NORMALISATION DES DONNÉES (lecture du schéma réel de chaque jeu) ══════════ */
var RX_TECH=/^(datagouv_[a-z_]*|consolidated_[a-z_]*|created_at|last_modified|datemaj|date_maj_donnees|id_pdc|num_pdl|observations|pivot|structure_nom_complet|identifiant|identifiant_sis|ubs|angle_g|auteur|num_puce_bac|id_ancien_tmp|code_anomalie|id_station_local|id_pdc_itinerance|id_pdc_local|coordonneesxy|latitude|longitude|ad_lat|ad_lon|code_insee_commune|code_departement|code_region|siren_amenageur|contact_amenageur|contact_operateur|telephone_operateur|nom_amenageur|date_creation|date_maj|date_mise_en_service|url_arrete|url_site_information|source|ref_geo|project_c|d_service|id_local|num_pt_vert|num_arbre|nom_com_quartier|id_parcellaire|ts|h|couleur_occup|pop|ccica_id|nometablissement|id_stationnement|id_sous_troncon|id_route_administrative|cle_ban|schedulelinkname|schedulelinkurl|hasurlschedule|websiteurl|websitename|friendlyurl|mail|courriel|site_web|_site_internet|accessfordeficient|accessforelder|accessforwheelchair|accessfordeaf|accessforblind|accessfordisabled|tete_de_serie|normalizedalias|alias|slug|friendlyurl|cle_ban|modification_date|fichetimestamp|id_station_itinerance|siren_amenageur|id|gid|fid|objectid|ogc_fid|recordid|uuid|code_insee|insee|idsurfs|ident|code_epci|epci|idccica|num_pt_vert|n_parc_x|n_parc_y|x|y|etat|ordre|rang|sigid|sig_id|updatedate|update_date|date_?maj|datemaj|last_?update|lastupdate|date_?modif|modified|timestamp|types?|cat|categorie_?id)$|^code_|geo|geom|shape|^lat|^lon|^lng|coord|url|lien|photo|image|_x$|_y$/i;
var RX_REF=/^(id|ref|reference|num|numero|no|n|code|ident|identifiant|matricule)_|_(id|ref|num|numero|code)$|^(ref|reference|numero|matricule|num_arbre|num_pei|id_emplacement|code_station)$/i;
var RX_REFX=/epci|insee|postal|commune|ccica|idsurfs|pt_vert|dept|com$/i;
var RX_CODEV=/^(cat|type|code|id)_?[0-9_]+$/i; /* valeurs techniques du type « Cat_12_07 » : jamais affichées */
var WORDS={access:"Accès",address:"Adresse",phone:"Téléphone",mail:"Email",modification:"Mise à jour",operateur:"opérateur",debut:"de début",fin:"de fin",nb:"Nombre de",nbr:"Nombre de",num:"N°",no:"N°",n:"N°",cp:"Code postal",tel:"Téléphone",adr:"Adresse",lib:"",libelle:"",typ:"Type",dt:"Date",si:"",hauteur:"Hauteur",largeur:"Largeur",couronne:"de couronne",annee:"Année",plantation:"de plantation",espece:"Espèce",essence:"Essence",genre:"Genre",horaires:"Horaires",email:"E-mail",mail:"E-mail",capacite:"Capacité",places:"places",arceaux:"arceaux",arceau:"arceau",acces:"Accès",gratuit:"Gratuit",payant:"Payant",categorie:"Catégorie",rubrique:"rubrique",produits:"produits",famille:"Famille de",activite:"activité",secteur:"Secteur d'",info:"Places",usager:"",appli:"",taux:"Taux",occup:"d'occupation",h:"Code"};
var KVSKIP=/^(info usager|info appli|taux occup|code|h)$/i; /* doublons techniques des parkings / circuits */
/* intitulés clairs pour le grand public (champs bruts des jeux open data) */
var LBL={periods:"Horaires",dayschedule:"Horaires du jour",prise_type_ef:"Prise domestique (E/F)",prise_type_2:"Prise Type 2",prise_type_combo_ccs:"Prise Combo CCS",prise_type_chademo:"Prise CHAdeMO",prise_type_autre:"Autre prise",paiement_autre:"Autre moyen de paiement",reservation:"Réservation possible",cable_t2_attache:"Câble Type 2 fourni",num_pdl:"Point de livraison",presentation_resume:"En bref",presentation_detail:"Présentation",structure_nom_usage:"Nom de la structure",bus:"Accès en bus",tram:"Accès en tram",bus_ligne:"Ligne de bus",tram_ligne:"Ligne de tram",bus_arret:"Arrêt de bus",tram_arret:"Arrêt de tram",
 accueil_rdv:"Sur rendez-vous",accueil_libre:"Sans rendez-vous",complement_adresse:"Complément d'adresse",code_postal:"Code postal",nom_marche:"Marché",jour:"Jour",horaire:"Horaires",
 date_debut:"Date de début",vp_critair:"Voitures · Crit'Air autorisés",vp_horaires:"Voitures · horaires",vul_critair:"Utilitaires · Crit'Air autorisés",vul_horaires:"Utilitaires · horaires",pl_critair:"Poids lourds · Crit'Air autorisés",pl_horaires:"Poids lourds · horaires",autobus_autocars_critair:"Bus et cars · Crit'Air autorisés",autobus_autocars_horaires:"Bus et cars · horaires",deux_rm_critair:"Deux-roues motorisés · Crit'Air autorisés",deux_rm_horaires:"Deux-roues motorisés · horaires",
 nbre_pdc:"Points de charge",puissance_nominale:"Puissance (kW)",implantation_station:"Type d'emplacement",nom_station:"Station",nom_operateur:"Opérateur",nom_enseigne:"Enseigne",gratuit:"Gratuit",paiement_acte:"Paiement sans abonnement",paiement_cb:"Paiement par carte",condition_acces:"Conditions d'accès",horaires:"Horaires",accessibilite_pmr:"Accessibilité PMR",restriction_gabarit:"Gabarit maximal",station_deux_roues:"Pour deux-roues",
 type:"Type",pompe_velo:"Pompe à vélo",remarque:"Remarque",nom_arret:"Arrêt le plus proche",commune:"Commune",programmation:"Programmation",troncon_existant:"Tronçon existant",priorite:"Priorité",commentaire:"Commentaire",numero:"Numéro",
 nb_doc_total:"Documents au total",nb_doc_acces_libre:"Documents en accès libre",nb_emprunt:"Emprunts",nb_retour:"Retours",serviceandactivities:"Services et activités",exceptionalschedule:"Horaires exceptionnels",types:"Catégorie",description:"Description",
 si_hauteur:"Hauteur",si_largeur_couronne:"Largeur de la couronne",si_diametre_fut:"Diamètre du tronc",si_essence:"Essence",genre:"Genre",annee_leve:"Année du relevé",info_complementaire:"Précisions",domanialite:"Domanialité",nbre_places:"Nombre de places",occupation:"Occupation",forme:"Forme",quartier_elu:"Quartier",rue:"Rue",secteur:"Secteur",
 debit_classe:"Classe de débit",pression_statique:"Pression statique",circuit:"Circuit",nom_parking:"Parking",realtimestatus:"État",opening_hours:"Horaires",website:"Site web",email:"E-mail",phone:"Téléphone",name:"Nom",address:"Adresse",access:"Accès"};
function pretty(m,n){
  if(LBL.hasOwnProperty(String(n).toLowerCase())) return LBL[String(n).toLowerCase()];
  var l=fieldLabel(m,n)||n;
  if(l===n||/_/.test(l)||/[a-z][A-Z]/.test(l)){
    var ws=l.replace(/([a-z])([A-Z])/g,"$1 $2").replace(/_/g," ").replace(/\s+/g," ").trim().toLowerCase().split(" ");
    l=ws.map(function(w){ var k=norm(w); return WORDS.hasOwnProperty(k)?WORDS[k]:w; }).filter(Boolean).join(" ").replace(/\b(de|d') ([aeiouyhéè])/gi,"d'$2").replace(/\s+/g," ").trim();
    l=l.charAt(0).toUpperCase()+l.slice(1);
  }
  return l;
}
function hasWord(v){ return typeof v==="string"&&/[A-Za-zÀ-ÿ]{3}/.test(v); }
function fnd(m,rec,rx,test){ var f=fieldsOf(m); for(var i=0;i<f.length;i++){ var n=f[i].name; if((rx.test(n)||rx.test(norm(f[i].label||"")))&&scal(rec[n])&&(!test||test(rec[n]))) return n; } return null; }
function splitAddr(a){ a=String(a||"").trim(); var mm=/^(\d+\s?(?:bis|ter|[a-z])?)\b[\s,]+(.+)$/i.exec(a); return mm?{num:mm[1],street:mm[2]}:{num:"",street:a}; }
function tc(s){ s=String(s||""); return s===s.toUpperCase()?s.toLowerCase().replace(/(^|[\s'-])(\S)/g,function(a,b,c){ return b+c.toUpperCase(); }).replace(/\b(De|Du|Des|La|Le|Les|Et|D'|L')\b/g,function(w){ return w.toLowerCase(); }):s; }
function shapeCenter(sh){ try{ var b=L.geoJSON(sh).getBounds(); if(b.isValid()){ var c=b.getCenter(); return {lat:c.lat,lon:c.lng}; } }catch(_){} return null; }
/* surface géodésique d'un polygone (m²) - calculée sur le tracé reçu */
function ringArea(r){ var R=6378137, a=0; if(r.length<3) return 0; for(var i=0;i<r.length;i++){ var p1=r[i], p2=r[(i+1)%r.length]; a+=(p2[0]-p1[0])*Math.PI/180*(2+Math.sin(p1[1]*Math.PI/180)+Math.sin(p2[1]*Math.PI/180)); } return Math.abs(a*R*R/2); }
function geoArea(sh){ var g=sh&&(sh.geometry||sh); if(!g) return null; var polys=g.type==="Polygon"?[g.coordinates]:(g.type==="MultiPolygon"?g.coordinates:null); if(!polys) return null;
  var s=0; polys.forEach(function(p){ p.forEach(function(r,k){ s+=k?-ringArea(r):ringArea(r); }); }); return s; }
function fmtArea(m2){ return m2==null?null:(m2>=10000?(m2/10000).toLocaleString("fr-FR",{maximumFractionDigits:2})+" ha ("+fmt(Math.round(m2))+" m²)":fmt(Math.round(m2))+" m²"); }
var RX_TEL=/^(?:\+33\s?|0)[1-9](?:[\s.-]?\d{2}){4}$/, RX_MAIL=/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i;

function normItems(s,x,near){
  var m=x.m, rs=(x.r&&x.r.results)||[]; if(!rs.length) return [];
  var r0=rs[0];
  var F={
    t:fnd(m,r0,RX_TITLE,hasWord), a:fnd(m,r0,/adress|adr|^rue|voie|localisation|lieu_?dit|emplacement_adr/i,hasWord), city:fnd(m,r0,/commune|ville|nom_com|libcom/i,hasWord),
    ref:fnd(m,r0,RX_REF,function(v){ return !RX_REFX.test(String(v)); }),
    wait:s.m==="wait"?numFieldAny(m,/attente|duree|temps|wait|delai|queue/i):null, op:openField(m),
    st:s.m==="status"?strField(m,rs,/etat|statut|traitement|status|situation/):null,
    free:s.m==="park"?(numFieldAny(m,/libre|free|dispo/i)||numField(m,r0,/libre|free|dispo/)):null, tot:s.m==="park"?(numFieldAny(m,/total|capacite|nb_places/i)||numField(m,r0,/total|capacite|nb_places/)):null,
    open:s.m==="park"?fnd(m,r0,/etat_descriptif|statut|ouvert/i,hasWord):null
  };
  if(F.ref&&RX_REFX.test(F.ref)) F.ref=null;
  var FUEL=s.id==="prix-des-carburants-en-france-flux-instantane-v2"?fuelFields(m,r0):null;
  if(s.m==="status"){ var fc=fnd(m,r0,/circuit|troncon|itineraire|parcours/i,hasWord); if(fc) F.t=fc; }
  if(F.t&&F.t===F.city) F.t=null;
  if(s.m==="cad") return normCad(s,x,near);
  /* champs multilingues des jeux « Lieux » (« "en_US": "…", "fr_FR": "…" ») → texte français seul */
  var STRIP=function(v){ if(typeof v!=="string"||!/<\/?(p|ul|li|br|div|span|strong|b|a)\b/i.test(v)) return v;
    return v.replace(/<li[^>]*>/gi," · ").replace(/<br\s*\/?>|<\/p>/gi," · ").replace(/<[^>]+>/g,"").replace(/&nbsp;/g," ").replace(/&amp;/g,"&").replace(/&#39;|&rsquo;/g,"'").replace(/&quot;/g,'"').replace(/\s+/g," ").replace(/^(\s*·\s*)+|(\s*·\s*)+$/g,"").replace(/(\s*·\s*){2,}/g," · ").trim(); };
  var I18N=function(v){ if(typeof v!=="string") return v; if(v.indexOf("fr_FR")>=0){ var mm=/"fr_FR"\s*:\s*"((?:[^"\\]|\\.)*)"/.exec(v); if(mm){ try{ v=JSON.parse('"'+mm[1]+'"'); }catch(_){ v=mm[1]; } } } return STRIP(v); };
  rs=rs.map(function(r){ var c={}; for(var k in r) c[k]=I18N(r[k]); return c; });
  var out=rs.map(function(r,i){
    var o={r:r,g:geoOf(r,m),shape:shapeOf(r,m)};
    var gt=o.shape?(o.shape.geometry?o.shape.geometry.type:o.shape.type):null; o.line=gt&&gt!=="Point";
    if(!o.g&&o.line) o.g=shapeCenter(o.shape);
    o.t=F.t&&hasWord(r[F.t])&&!/^https?:/i.test(String(r[F.t]))?tc(String(r[F.t]).trim()):null;   /* jamais une adresse web comme titre */
    var ad=F.a?splitAddr(r[F.a]):{num:"",street:""}; o.num=ad.num; o.street=ad.street?tc(ad.street):"";
    o.city=F.city?tc(r[F.city]):""; if(o.city&&o.street&&norm(o.street)===norm(o.city)) o.street="";
    if(o.t&&o.city&&norm(o.t)===norm(o.city)) o.t=null;
    o.ref=F.ref&&scal(r[F.ref])?String(r[F.ref]):"";
    o.km=near&&o.g?distKm(near,o.g):null;
    var stl=F.op&&scal(r[F.op])?stLab(r[F.op]):null; if(stl){ o.stat=stl[0]; o.closed=stl[1]==="bad"; }
    if(s.m==="wait"){ var wr=F.wait?r[F.wait]:null, w=(wr!=null&&wr!=="")?+wr:NaN; o.val=isFinite(w)&&!o.closed?w:null;
      if(o.val!=null){ o.lv=lvlWait(o.val); o.vh=Math.round(o.val)+'<small>min</small>'; o.lbl=Math.round(o.val)+" min"; }
      else if(stl){ o.lv=stl[1]; o.vh='<span style="font-size:12.5px;font-weight:800">'+esc(stl[0])+'</span>'; o.lbl=stl[0]; }
      else { o.lv=""; o.vh="–"; } }
    else if(s.m==="traffic"){ o.lv=siracLv(r); o.val=siracTx(r); o.stat=o.lv==="bad"?"Trafic saturé":(o.lv==="warn"?"Trafic dense":(o.lv==="ok"?"Trafic fluide":"Pas de mesure")); o.vh='<span style="font-size:11.5px;font-weight:800">'+(o.lv==="bad"?"Saturé":o.lv==="warn"?"Dense":o.lv==="ok"?"Fluide":"—")+'</span>'; o.lbl=o.lv==="bad"?"Saturé":o.lv==="warn"?"Dense":o.lv==="ok"?"Fluide":""; o.lbl=""; }
    else if(F.st){ var sv=r[F.st]?String(r[F.st]):""; o.stat=sv; o.lv=lvlStatus(sv); o.vh=o.lv==="ok"?"✓":(o.lv==="warn"?"…":(o.lv==="bad"?"!":"❄️")); }
    else if(F.free){ var fr=+r[F.free], tt=F.tot?+r[F.tot]:null, op=F.open?String(r[F.open]):(stl?stl[0]:""); o.val=isFinite(fr)?fr:null; o.tot=isFinite(tt)?tt:null; o.closed=/ferm|indispo/i.test(op);
      o.lv=o.closed?"bad":(o.val==null?"":(o.tot?(o.val/o.tot>.2?"ok":(o.val>0?"warn":"bad")):(o.val>20?"ok":(o.val>0?"warn":"bad")))); o.vh=(o.val!=null?fmt(o.val):"–")+'<small>'+(o.val!=null&&o.val<=1?"libre":"libres")+'</small>'; o.lbl=o.val!=null?fmt(o.val):""; o.stat=op; }
    else o.lv="";
    o.kv=[]; if(stl&&s.m!=="park"&&s.m!=="wait") o.kv.push(["État",stl[0]]); var used=[F.t,F.a,F.city,F.ref,F.wait,F.st,F.free,F.op,F.tot,F.open].filter(Boolean);
    fieldsOf(m).forEach(function(f){ var n=f.name, v=r[n]; if(used.indexOf(n)>=0||RX_TECH.test(n)||RX_OPENF.test(n)||!scal(v)) return;
      if(typeof v==="string"){ v=v.trim(); if(RX_TEL.test(v)){ o.tel=o.tel||v; } else if(RX_MAIL.test(v)){ o.mail=o.mail||v; return; } }
      if(typeof v==="string"&&/^[A-Z_]{3,}$/.test(v)){ var tv=stLab(v); if(tv[1]) v=tv[0]; } if(typeof v==="string"&&(/^\s*[\[{]/.test(v)||/^https?:/.test(v)||!v.trim()||RX_CODEV.test(v))) return;
      if(typeof v==="string"&&/^(true|false)$/i.test(v.trim())) v=/^true$/i.test(v.trim()); if(typeof v==="boolean") v=v?"Oui":"Non"; if(f.type==="datetime"||f.type==="date"){ var d=new Date(v); if(!isNaN(d)) v=d.toLocaleString("fr-FR",{day:"2-digit",month:"2-digit",year:"numeric",hour:f.type==="datetime"?"2-digit":undefined,minute:f.type==="datetime"?"2-digit":undefined}); }
      if(typeof v==="number") v=fmt(v);
      if(norm(v)===norm(o.t)||norm(v)===norm(o.city)) return;
      var lb=pretty(m,n); if(KVSKIP.test(lb)||lb.length<=1) return;
      o.kv.push([lb,String(v)]); });
    /* accessibilité (jeux « Lieux » de l'Eurométropole) : 5 champs officiels 0/1 */
    var AF=[["accessforwheelchair","Fauteuil roulant"],["accessforblind","Malvoyants"],["accessfordeaf","Malentendants"],["accessfordeficient","Handicap mental"],["accessforelder","Personnes âgées"]];
    var hasAF=AF.some(function(a){ return a[0] in r; });
    if(hasAF){ var yes=AF.filter(function(a){ return +r[a[0]]===1||r[a[0]]===true; }).map(function(a){ return a[1].toLowerCase(); });
      o.kv=o.kv.filter(function(p){ return !/^(accessible pmr|accessfor)/i.test(norm(p[0]))&&!/^access ?for/i.test(p[0]); });
      o.kv.unshift(["♿ Accessibilité", yes.length?"adapté "+(yes.length===5?"à tous les handicaps":yes.join(", ")):"aucun aménagement signalé"]);
      AF.forEach(function(a){ if(a[0] in r) o.kv.push([a[1],(+r[a[0]]===1||r[a[0]]===true)?"Oui":"Non"]); }); }
    if(s.m==="park"&&o.tot) o.kv.unshift(["Places au total",fmt(o.tot)]);
    if(s.m==="park"&&o.val!=null&&o.tot) o.kv.splice(1,0,["Occupation",Math.round((1-o.val/o.tot)*100)+" %"]);
    try{ liveDecor(o,s); }catch(_){}
    o.url=urlOf(r);
    /* coordonnées utiles, par ordre de pertinence (site officiel du lieu > lien horaires > fiche strasbourg.eu) */
    var U=function(v){ return (typeof v==="string"&&/^https?:\/\/\S+$/.test(v.trim()))?v.trim():null; };
    o.web=U(r.websiteurl)||U(r.site_web)||U(r.siteurl)||U(r.site_internet)||U(r._site_internet)||U(r.url_site)||U(r.web)||null;
    o.hlink=+r.hasurlschedule===1?U(r.schedulelinkurl):null;
    o.fiche=U(r.friendlyurl);
    if(!o.mail){ ["mail","courriel","email","e_mail","contact_operateur"].some(function(k){ var v=r[k]; if(typeof v==="string"&&RX_MAIL.test(v.trim())){ o.mail=v.trim(); return true; } }); }
    if(!o.tel){ ["phone","telephone","tel","telephone_operateur"].some(function(k){ var v=r[k]; if(typeof v==="string"&&/\d{2}.*\d{2}/.test(v)){ o.tel=v.trim(); return true; } }); }
    if(o.web||o.fiche) o.url=o.web||o.fiche;
    o.key=(o.ref||"")+"|"+(o.t||"")+"|"+(o.g?o.g.lat.toFixed(5)+","+o.g.lon.toFixed(5):i);
    if(!o.t){ o.t=s.one||s.t; o.gen=1; }
    if(s.m==="traffic"){ o.t=String(o.t||"").replace(/\s*-+>\s*/g," → ");
      o.kv=o.kv.map(function(p){ var l=norm(p[0]).trim(), v=String(p[1]); if(/^taux liss/.test(l)) return ["Taux d'occupation lissé",v+" %"]; if(/^taux$/.test(l)) return ["Taux d'occupation",v+" %"]; if(/^debit liss/.test(l)) return ["Débit lissé",v]; if(/^debit$/.test(l)) return ["Débit",v]; return p; });
      var rk=function(x){ return x[0]==="Taux d'occupation"?0:x[0]==="Taux d'occupation lissé"?1:x[0]==="Débit"?2:x[0]==="Débit lissé"?3:4; }; o.kv.sort(function(a,b){ return rk(a)-rk(b); }); }
    if(s.m==="gen"&&typeof rcField==="function"){ var _rk=rcField(r,/^real_?time_?status$/i), _ok=rcField(r,/^is_?open$/i), _qk=rcField(r,/^(occupation|frequentation|nb_?personnes)$/i);
      var _rf=_rk?RT_FREQ[String(r[_rk]||"").toUpperCase()]:null, _op=_ok!=null&&r[_ok]!=null&&r[_ok]!==""?/^(1|true|oui)$/i.test(String(r[_ok])):null, _q=_qk!=null&&r[_qk]!=null&&r[_qk]!==""&&isFinite(+r[_qk])?+r[_qk]:null;
      if(_op===false){ o.closed=true; o.lv="bad"; o.stat="Fermé"; o.live="Fermé"; }
      else if(_q!=null||(_rf&&_rf[2])){ o.lv=_rf?_rf[1]:""; if(_q!=null){ o.val=_q; o.vh=fmt(_q)+'<small>'+(_q<=1?"pers.":"pers.")+'</small>'; o.lbl=fmt(_q); } o.live=[_q!=null?fmt(_q)+(_q<=1?" personne":" personnes"):"",_rf&&_rf[2]?_rf[0]:""].filter(Boolean).join(" · "); o.stat=_rf&&_rf[2]?_rf[0]:(_op?"Ouvert":""); } }
    if(FUEL) fuelItem(o,r,FUEL);
    return o;
  });
  if(FUEL) fuelRank(out);
  return out;
}
/* Stations-service (flux instantané du ministère de l'Économie) : prix réels publiés par chaque station */
var FUELS=[["gazole","Gazole"],["e10","SP95-E10"],["sp95","SP95"],["sp98","SP98"],["e85","E85"],["gplc","GPLc"]];
function fuelFields(m,r0){ var f={}, n=0; FUELS.forEach(function(x){ var k=x[0]+"_prix"; if(r0&&Object.prototype.hasOwnProperty.call(r0,k)){ f[x[0]]=k; n++; } else fieldsOf(m).forEach(function(ff){ if(ff.name.toLowerCase()===k){ f[x[0]]=ff.name; n++; } }); }); return n?f:null; }
function fuelItem(o,r,FU){
  var list=[]; FUELS.forEach(function(x){ var k=FU[x[0]]; if(!k) return; var v=r[k]; v=(v==null||v==="")?NaN:+v; if(!isFinite(v)||v<=0) return; if(v>20) v=v/1000; var mj=r[x[0]+"_maj"], d=mj?new Date(mj):null; list.push({k:x[0],n:x[1],v:v,d:(d&&!isNaN(d))?d:null}); });
  o.fuel=list; var main=list.filter(function(f){ return f.k==="gazole"; })[0]||list[0];
  var vc=String(o.city||"").toLowerCase().replace(/(^|[\s\-'])(\S)/g,function(a,b,c){ return b+c.toUpperCase(); }); o.t="Station-service"+(vc?" · "+vc:""); o.gen=0;
  if(main){ o.val=main.v; o.vh=main.v.toFixed(3).replace(".",",")+'<small>'+esc(main.n)+'</small>'; o.lbl=main.v.toFixed(2).replace(".",",")+" €"; o.stat=main.n+" "+main.v.toFixed(3).replace(".",",")+" €"; }
  else { o.vh="⛽"; o.stat="Prix non publiés"; }
  var kv=list.map(function(f){ return [f.n,f.v.toFixed(3).replace(".",",")+" €"+(f.d?" · "+f.d.toLocaleDateString("fr-FR",{day:"2-digit",month:"2-digit"}):"")]; });
  var h24=r.horaires_automate_24_24; if(h24!=null&&h24!=="") kv.push(["Automate 24 h/24",/^(oui|true|1)$/i.test(String(h24))?"Oui":"Non"]);
  var ko=r.carburants_indisponibles; if(Array.isArray(ko)&&ko.length) kv.push(["Indisponibles",ko.join(", ")]); else if(typeof ko==="string"&&ko.trim()&&!/^\s*[\[{]/.test(ko)) kv.push(["Indisponibles",ko]);
  var keep=o.kv.filter(function(p){ return !/prix|maj|rupture|carburant|automate|horaires|services|^id$|latitude|longitude|pop|code|region|d[ée]partement/i.test(norm(p[0])); });
  o.kv=kv.concat(keep);
}
function fuelRank(items){ var v=items.filter(function(o){ return o.fuel&&o.fuel.length&&o.val!=null; }).map(function(o){ return o.val; }).sort(function(a,b){ return a-b; }); if(v.length<4) return;
  var q=v[Math.floor((v.length-1)/3)]; items.forEach(function(o){ if(o.val!=null&&o.fuel) o.lv=o.val<=q?"ok":""; }); }
/* Cadastre : lecture des champs réels (département, commune, section, parcelle) */
function normCad(s,x,near){
  var m=x.m, rs=(x.r&&x.r.results)||[]; if(!rs.length) return [];
  var r0=rs[0];
  var F={city:fnd(m,r0,/commune|nom_com|libcom|ville/i,hasWord), dep:fnd(m,r0,/dept|dep$|departement/i), com:fnd(m,r0,/num_com|code_com|^com$|insee/i),
    sec:fnd(m,r0,/section/i), par:fnd(m,r0,/parcelle$|^n_parcelle|num_parc|^parcelle|numero/i), pre:fnd(m,r0,/prefixe|pref/i)};
  return rs.map(function(r,i){
    var o={r:r,cad:1,shape:shapeOf(r,m),g:geoOf(r,m)}; if(!o.g&&o.shape) o.g=shapeCenter(o.shape);
    o.city=F.city?tc(r[F.city]):""; o.sec=F.sec?String(r[F.sec]):""; o.par=F.par?String(r[F.par]):""; o.dep=F.dep?String(r[F.dep]):""; o.com=F.com?String(r[F.com]):""; o.pre=F.pre&&scal(r[F.pre])?String(r[F.pre]):"";
    o.area=geoArea(o.shape);
    o.t="Parcelle "+(o.par||"?")+(o.sec?" · section "+o.sec:"");
    o.ref=[o.dep,o.com?("000"+o.com).slice(-3):"",o.pre,o.sec,o.par].filter(Boolean).join(" ");
    o.km=near&&o.g?distKm(near,o.g):null; o.lv=""; o.vh="📐";
    o.kv=[]; if(o.city) o.kv.push(["Commune",o.city]); if(o.sec) o.kv.push(["Section",o.sec]); if(o.par) o.kv.push(["N° de parcelle",o.par]);
    if(o.area!=null) o.kv.push(["Surface",fmtArea(o.area)]); if(o.dep) o.kv.push(["Département",o.dep]); if(o.com) o.kv.push(["Code commune",o.com]);
    if(o.g) o.kv.push(["Centre de la parcelle",o.g.lat.toFixed(6)+", "+o.g.lon.toFixed(6)]);
    o.key="cad|"+o.ref+"|"+(o.g?o.g.lat.toFixed(6):i);
    return o;
  });
}
var PROP={electric:"Électrique",electric_assist:"Électrique",combustion:"Thermique",combustion_diesel:"Diesel",hybrid:"Hybride",plug_in_hybrid:"Hybride rechargeable",human:"Musculaire",hydrogen_fuel_cell:"Hydrogène"};
function normGbfs(s,st,near){
  var ap=s.id==="autopartage_gbfs";
  return st.map(function(z,i){
    var o={g:isFinite(z.lat)?{lat:z.lat,lon:z.lon}:null,t:tc(z.name),city:"",km:null};
    var ad=splitAddr(z.addr||""); o.num=ad.num; o.street=ad.street?tc(ad.street):"";
    o.km=near&&o.g?distKm(near,o.g):null; o.val=z.bikes; o.docks=z.docks;
    o.lv=!z.on?"bad":(z.bikes>=3?"ok":(z.bikes>0?"warn":"bad")); o.vh=(z.bikes!=null?z.bikes:"–")+'<small>dispo</small>'; o.lbl=z.bikes!=null?String(z.bikes):"";
    var cap=z.cap!=null&&isFinite(+z.cap)&&+z.cap>0?+z.cap:null, dis=z.dis!=null&&isFinite(+z.dis)?+z.dis:null;
    o.ap=ap; o.cap=cap; o.on=!!z.on; o.types=z.types||[]; if(z.tel) o.tel=z.tel; if(z.web) o.url=z.web;
    o.out=(ap&&cap!=null&&z.bikes!=null)?Math.max(0,cap-z.bikes-(dis||0)):null;
    o.kv=[]; if(z.bikes!=null) o.kv.push([ap?"Véhicules disponibles":"Vélos disponibles",String(z.bikes)]);
    if(ap){ if(o.out!=null) o.kv.push(["Absentes de la station",String(o.out)]); if(cap!=null) o.kv.push(["Capacité de la station",String(cap)]); if(dis) o.kv.push(["Indisponibles",String(dis)]); if(z.docks>0) o.kv.push(["Places libres pour déposer",String(z.docks)]); }
    else { if(z.docks!=null) o.kv.push(["Places libres pour déposer",String(z.docks)]); if(z.cap) o.kv.push(["Capacité",String(z.cap)]); }
    o.kv.push(["État",z.on?"En service":"Hors service"]);
    if(ap&&z.ret===false) o.kv.push(["Restitution","Fermée"]);
    if(z.ts){ var d=new Date(z.ts); if(!isNaN(d)) o.kv.push(["Dernier relevé de la station",d.toLocaleTimeString("fr-FR",{hour:"2-digit",minute:"2-digit"})]); }
    o.key="gb|"+z.name+"|"+(o.g?o.g.lat.toFixed(5):i); return o;
  });
}

/* ══════════ ADRESSES (géocodage inverse groupé, pour situer chaque point par rue) ══════════ */
var RG={};
function parseCSV(t){ var rows=[],row=[],f="",q=false; for(var i=0;i<t.length;i++){ var c=t[i]; if(q){ if(c==='"'){ if(t[i+1]==='"'){ f+='"'; i++; } else q=false; } else f+=c; } else if(c==='"') q=true; else if(c===","){ row.push(f); f=""; } else if(c==="\n"){ row.push(f); rows.push(row); row=[]; f=""; } else if(c!=="\r") f+=c; } if(f||row.length){ row.push(f); rows.push(row); } return rows; }
function revBatch(pts){
  var csv="lat,lon\n"+pts.map(function(p){ return p.lat.toFixed(6)+","+p.lon.toFixed(6); }).join("\n")+"\n";
  function post(u){ var fd=new FormData(); fd.append("data",new Blob([csv],{type:"text/csv"}),"points.csv");
    var ctl=(typeof AbortController!=="undefined")?new AbortController():null, tm=setTimeout(function(){ try{ ctl&&ctl.abort(); }catch(_){} },15000);
    return fetch(u,{method:"POST",body:fd,signal:ctl?ctl.signal:undefined}).then(function(r){ clearTimeout(tm); if(!r.ok) throw new Error("HTTP "+r.status); return r.text(); }); }
  return post("https://api-adresse.data.gouv.fr/reverse/csv/").catch(function(){ return post("https://data.geopf.fr/geocodage/reverse/csv"); }).then(function(txt){
    var rows=parseCSV(txt), h=rows.shift()||[], ix=function(n){ return h.indexOf(n); };
    var iS=ix("result_street"), iN=ix("result_name"), iH=ix("result_housenumber"), iC=ix("result_city"), iT=ix("result_type");
    return rows.map(function(r){ var typ=iT>=0?r[iT]:"", street=(iS>=0&&r[iS])?r[iS]:(typ==="street"&&iN>=0?r[iN]:(typ==="housenumber"&&iN>=0?String(r[iN]).replace(/^\S+\s/,""):"")); return {street:street,num:iH>=0?r[iH]:"",city:iC>=0?r[iC]:""}; });
  });
}
function enrich(items,done){
  var need=items.filter(function(o){ return o.g&&(!o.street||!o.city)&&!o.rg&&!o.adr; }).slice(0,150), todo=[];
  need.forEach(function(o){ var k=o.g.lat.toFixed(5)+","+o.g.lon.toFixed(5); if(RG[k]){ apply(o,RG[k]); } else todo.push(o); });
  function apply(o,a){ o.rg=1; if(!o.street&&a.street){ o.street=a.street; if(!o.num&&a.num) o.num=a.num; } if(!o.city&&a.city) o.city=a.city; }
  if(!todo.length){ if(need.length) done(); return; }
  revBatch(todo.map(function(o){ return o.g; })).then(function(res){ todo.forEach(function(o,i){ var a=res[i]||{}; RG[o.g.lat.toFixed(5)+","+o.g.lon.toFixed(5)]=a; apply(o,a); }); done(); }).catch(function(){ todo.forEach(function(o){ o.rg=1; }); });
}

/* ══════════ POSITIONS RÉELLES ══════════
   Certains jeux temps réel (ex. attente en mairie) ne publient PAS de coordonnées.
   1) on les relie au jeu officiel « Lieux · Mairies de quartier et Centre administratif » (même identifiant SIG, sinon même nom) ;
   2) à défaut, on géocode l'adresse publiée avec la Base Adresse Nationale (api-adresse.data.gouv.fr).
   Aucun point n'est jamais placé « au hasard » : sans position fiable, le lieu reste dans la liste mais n'a pas de pastille. */
var LIEUX=null, LIEUX_ID="lieux_mairies-de-quartier-et-centre-administratif";
function nameKey(s){ return norm(s).replace(/accueil et formalites.*$/,"").replace(/\b(mairie|de|du|des|quartier|la|le|les|d|l)\b/g," ").replace(/[^a-z0-9]+/g," ").trim(); }
function lieuxRecs(){
  return records(LIEUX_ID,{limit:100}).catch(function(){
    var B="https://opendata.strasbourg.eu/api/explore/v2.1/catalog/datasets/"+LIEUX_ID;
    return Promise.all([getJSON(B),getJSON(B+"/records?limit=100")]).then(function(a){ return {m:a[0],r:a[1]}; });
  });
}
function lieuxIndex(){
  if(LIEUX) return LIEUX;
  LIEUX=lieuxRecs().then(function(x){
    var m=x.m, rs=(x.r&&x.r.results)||[], idx={sig:{},name:{},n:0}; if(!rs.length) return idx;
    var tf=fnd(m,rs[0],RX_TITLE,hasWord), af=fnd(m,rs[0],/adress|adr|^rue|voie/i,hasWord), cf=fnd(m,rs[0],/commune|ville|nom_com|libcom/i,hasWord);
    rs.forEach(function(r){ var g=geoOf(r,m); if(!g) return; var e={g:g,addr:af&&r[af]?String(r[af]):"",city:cf&&r[cf]?tc(r[cf]):"",tel:"",url:urlOf(r)};
      for(var k in r){ var v=r[k]; if(typeof v!=="string") continue; v=v.trim(); if(/^\d+_[A-Z]{2,5}_\d+$/.test(v)) idx.sig[v]=e; else if(!e.tel&&RX_TEL.test(v)) e.tel=v; }
      if(tf&&r[tf]){ var nk=nameKey(r[tf]); if(nk) idx.name[nk]=e; } idx.n++; });
    return idx;
  }).catch(function(){ LIEUX=null; return null; });
  return LIEUX;
}
function placeMairies(items){
  var miss=items.filter(function(o){ return !o.g; }); if(!miss.length) return Promise.resolve(items);
  return lieuxIndex().then(function(idx){
    if(!idx) return items;
    miss.forEach(function(o){ var e=null, r=o.r||{};
      for(var k in r){ var v=r[k]; if(typeof v==="string"&&idx.sig[v.trim()]){ e=idx.sig[v.trim()]; break; } }
      if(!e){ var nk=nameKey(o.t||""); if(nk){ e=idx.name[nk]||null; if(!e) for(var kk in idx.name){ if(kk&&(kk.indexOf(nk)>=0||nk.indexOf(kk)>=0)){ e=idx.name[kk]; break; } } } }
      if(!e) return;
      o.g={lat:e.g.lat,lon:e.g.lon}; o.geoSrc="lieux";
      if(e.addr&&!o.street){ var ad=splitAddr(e.addr); o.num=ad.num; o.street=tc(ad.street); }
      if(e.city&&!o.city) o.city=e.city; if(e.tel&&!o.tel) o.tel=e.tel; if(e.url&&!o.url) o.url=e.url; });
    return items;
  });
}
/* géocodage officiel groupé (BAN) des adresses publiées sans coordonnées */
var GC={};
function geocodeAddr(items){
  var need=items.filter(function(o){ return !o.g&&o.street&&!o.gcTried; }).slice(0,120); if(!need.length) return Promise.resolve(items);
  var rows=need.map(function(o){ o.gcTried=1; return [(o.num?o.num+" ":"")+o.street,o.city||"Strasbourg"]; });
  var todo=[], idx=[]; rows.forEach(function(r,i){ var k=norm(r.join("|")); if(GC[k]){ apply(need[i],GC[k]); } else { todo.push(r); idx.push(i); } });
  function apply(o,a){ if(a&&a.lat){ o.g={lat:a.lat,lon:a.lon}; o.geoSrc="ban"; } }
  if(!todo.length) return Promise.resolve(items);
  var csv="adresse,ville\n"+todo.map(function(r){ return '"'+String(r[0]).replace(/"/g,'""')+'","'+String(r[1]).replace(/"/g,'""')+'"'; }).join("\n")+"\n";
  function post(u){ var fd=new FormData(); fd.append("data",new Blob([csv],{type:"text/csv"}),"a.csv"); fd.append("columns","adresse"); fd.append("columns","ville");
    return fetch(u,{method:"POST",body:fd}).then(function(r){ if(!r.ok) throw new Error("HTTP "+r.status); return r.text(); }); }
  return post("https://api-adresse.data.gouv.fr/search/csv/").catch(function(){ return post("https://data.geopf.fr/geocodage/search/csv"); }).then(function(t){
    var rs=parseCSV(t), h=rs.shift()||[], iLa=h.indexOf("latitude"), iLo=h.indexOf("longitude"), iS=h.indexOf("result_score");
    rs.forEach(function(r,j){ var i=idx[j]; if(i==null) return; var sc=iS>=0?parseFloat(r[iS]):0, la=parseFloat(r[iLa]), lo=parseFloat(r[iLo]);
      var a=(sc>=.6&&isFinite(la)&&isFinite(lo))?{lat:la,lon:lo}:{lat:null}; GC[norm(todo[j].join("|"))]=a; apply(need[i],a); });
    return items;
  }).catch(function(){ return items; });
}
function withGeo(s,items){
  var p=Promise.resolve(items);
  if(s&&s.m==="wait") p=p.then(placeMairies);
  return p.then(geocodeAddr).then(function(a){ return a; },function(){ return items; });
}

/* ══════════ CHARGEMENT COMMUN (liste de choix ET carte) ══════════ */
function fetchItems(s,c,uNear,H){
  var p;
  if(s.m==="multi") p=loadMulti(c,uNear).then(function(a){ H.total=a.length; return a; });
  else if(s.m==="gbfs") p=gbfsLive(s.id).then(function(g){ if(g.st&&g.st.length){ H.total=g.st.length; return normGbfs(s,g.st,uNear); } H.total=g.x.r.total_count||0; return normItems(s,g.x,uNear); });
  else if(s.m==="cad") p=cadAround(c,uNear,H);
  else if(s.m==="cam") p=Promise.resolve(camItems(c,uNear)).then(function(a){ H.total=a.length; return a; });
  else p=records(s.id,{limit:100,near:c}).then(function(x){ H.total=x.r.total_count||0; H.offset=(x.r.results||[]).length; return normItems(s,x,uNear); });
  return p.then(function(a){ return s.m==="multi"||s.m==="cad"||s.m==="cam"?a:withGeo(s,a); }).then(function(a){ a.forEach(function(o){ if(o.g&&o.dc==null) o.dc=distKm(c,o.g); if(o.g&&o.km==null&&uNear) o.km=distKm(uNear,o.g); }); return a; });
}
function headLine(s,items,total,uNear){
  var n=items.length, parts=[];
  if(s.m==="wait"){ var v=items.filter(function(o){ return o.val!=null; }).sort(function(a,b){ return a.val-b.val; }), op=items.filter(function(o){ return o.stat==="Ouvert"||o.val!=null; }).length;
    if(v.length) parts.push('<i class="u-dot"></i>Attente la plus courte : '+Math.round(v[0].val)+' min'); else if(items.some(function(o){ return o.stat; })) parts.push(op?'<i class="u-dot"></i>'+op+' ouverte'+(op>1?'s':''):'Toutes fermées en ce moment'); parts.push(n+" "+agr(n,"mairie")); }
  else if(s.m==="park"){ var f=0; items.forEach(function(o){ if(o.val>0&&!o.closed) f+=o.val; }); parts.push('<i class="u-dot"></i>'+fmt(f)+" "+agr(f,"place libre","places libres")); parts.push(n+" "+agr(n,"parking")); }
  else if(s.m==="gbfs"){ var b=0; items.forEach(function(o){ if(o.val>0) b+=o.val; }); parts.push('<i class="u-dot"></i>'+fmt(b)+" "+(s.id==="autopartage_gbfs"?agr(b,"véhicule disponible","véhicules disponibles"):agr(b,"vélo disponible","vélos disponibles"))); parts.push(n+" "+agr(n,"station")); }
  else if(s.m==="status"){ var c={ok:0,warn:0,bad:0}; items.forEach(function(o){ if(o.lv) c[o.lv]++; }); parts.push('<i class="u-dot"></i>'+n+" "+agr(n,"circuit")); if(c.warn) parts.push(c.warn+" en cours"); if(c.bad) parts.push(c.bad+" à traiter"); if(!c.warn&&!c.bad) parts.push("aucune intervention en cours"); }
  else if(s.m==="multi") parts.push((uNear?'<i class="u-dot"></i>'+n+" "+unitN(n,"lieux")+" autour de vous":n+" "+unitN(n,"lieux")+" autour du centre"));
  else if(s.m==="cad") parts.push(n?n+" parcelles affichées · touchez la carte pour identifier":"Touchez la carte pour identifier une parcelle");
  else parts.push(total>n?fmt(n)+" "+unitN(n,s.u||"éléments")+" "+(n>1?"les plus proches":"le plus proche")+" sur "+fmt(total):fmt(n)+" "+unitN(n,s.u||"éléments"));
  return parts.join(" · ");
}

/* ══════════ LISTE DE CHOIX (avant la carte) : tout voir, filtrer, trier, choisir ══════════ */
var CAMCAT={ville:"Ville",trafic:"Trafic routier",route:"Route",autoroute:"Autoroute",montagne:"Montagne",mer:"Mer",littoral:"Littoral",aeroport:"Aéroport",gare:"Gare",nature:"Nature"};
function camItems(c,uNear){ var prem=camPrem(); return camList().map(function(x){ var g={lat:+x.lat,lon:+x.lng};
  return {g:g,t:x.name,city:x.loc||"",street:"",num:"",cam:x.id,camc:x.cat,desc:x.desc||"",lv:"",vh:"📹",lbl:"",kv:[["Lieu",x.loc||""],["Catégorie",CAMCAT[x.cat]||cap(x.cat||"")],["Visionnage",prem?"En direct (Premium actif)":"Réservé à Premium"]].filter(function(p){ return p[1]; }),km:uNear?distKm(uNear,g):null,dc:distKm(c,g),key:"cam|"+x.id}; }); }
function openCam(o){
  haptic();
  if(!camPrem()){ if(window.sgPaywall){ window.sgPaywall("les caméras en direct"); } else toast("Le direct des caméras fait partie de Premium"); return; }
  if(window.SGCAM&&window.SGCAM.open){ window.SGCAM.open(o.cam); } else toast("Lecteur vidéo momentanément indisponible");
}
var SORTS={traffic:[["val","Les plus chargés"],["near","Les plus proches"],["street","Par rue"],["az","De A à Z"]],wait:[["val","Attente la plus courte"],["near","Les plus proches"],["street","Par rue"],["az","De A à Z"]],park:[["val","Le plus de places"],["near","Les plus proches"],["street","Par rue"],["az","De A à Z"]],gbfs:[["near","Les plus proches"],["val","Le plus de vélos"],["street","Par rue"],["az","De A à Z"]],status:[["near","Les plus proches"],["street","Par rue"],["az","De A à Z"]],gen:[["near","Les plus proches"],["street","Par rue"],["az","De A à Z"]]};
var FILTS={traffic:[["jam","Saturés ou denses"]],wait:[["open","Ouvertes"]],park:[["free","Avec places libres"]],gbfs:[["avail","Disponibles"]],status:[["active","Intervention en cours"]]};
function fOk(o,f){ if(f==="jam") return o.lv==="bad"||o.lv==="warn"; if(f==="open") return o.stat==="Ouvert"||o.val!=null; if(f==="free") return !o.closed&&o.val>0; if(f==="avail") return o.val>0; if(f==="active") return o.lv==="warn"||o.lv==="bad"; return true; }
function sorts(s){ if(s.id==="prix-des-carburants-en-france-flux-instantane-v2") return [["val","Le moins cher (gazole)"],["near","Les plus proches"],["street","Par rue"],["az","De A à Z"]]; var a=SORTS[s.m]||SORTS.gen; if(s.id==="autopartage_gbfs") a=a.map(function(x){ return x[0]==="val"?["val","Le plus de véhicules"]:x; }); return a; }
function defSort(s){ if(PR.sort==="az") return "az"; if(s.m==="wait"||s.id==="prix-des-carburants-en-france-flux-instantane-v2") return "val"; return "near"; }
function sortBy(a,how,s){
  var b=a.slice(), dk=function(o){ return o.km!=null?o.km:(o.dc!=null?o.dc:1e9); }, tt=function(o){ return String(o.gen&&o.street?o.street:o.t||""); };
  if(how==="az") b.sort(function(x,y){ return tt(x).localeCompare(tt(y),"fr",{numeric:true,sensitivity:"base"}); });
  else if(how==="val"&&s.m==="traffic"){ var rk={bad:0,warn:1,ok:2,"":3}; b.sort(function(x,y){ return (rk[x.lv]-rk[y.lv])||dk(x)-dk(y); }); }
  else if(how==="val"&&s.id==="prix-des-carburants-en-france-flux-instantane-v2"){ b.sort(function(x,y){ var A=x.val==null?1e9:x.val, B=y.val==null?1e9:y.val; return A-B||dk(x)-dk(y); }); }
  else if(how==="val"){ if(s.m==="wait") b.sort(function(x,y){ var A=x.val==null?(x.closed?2e9:1e9):x.val, B=y.val==null?(y.closed?2e9:1e9):y.val; return A-B||dk(x)-dk(y); });
    else b.sort(function(x,y){ var A=x.closed||x.val==null?-1:x.val, B=y.closed||y.val==null?-1:y.val; return B-A||dk(x)-dk(y); }); }
  else if(how==="street") b.sort(function(x,y){ var gx=groupKey(x), gy=groupKey(y), nx=/^(Adresse non|Autour de)/.test(gx), ny=/^(Adresse non|Autour de)/.test(gy); if(nx!==ny) return nx?1:-1; return gx.localeCompare(gy,"fr",{sensitivity:"base",numeric:true})||String(x.num||x.ref||"").localeCompare(String(y.num||y.ref||""),"fr",{numeric:true})||tt(x).localeCompare(tt(y),"fr"); });
  else b.sort(function(x,y){ return dk(x)-dk(y); });
  return b;
}
function bindPk(){
  $("u-kb").onclick=function(){ closePk(); };
  $("u-kr").onclick=function(){ if(ui.pk){ loadPk(false); toast("Actualisé"); } };
  $("u-kstar").onclick=function(){ if(!ui.pk||ui.pk.s.id==="_carte") return; toggleFavS(ui.pk.s.id); starPk(); };
  var q=$("u-kq");
  q.addEventListener("input",function(){ if(!ui.pk) return; ui.pk.q=q.value; $("u-ksin").classList.toggle("has",!!q.value); clearTimeout(ui.kqT); ui.kqT=setTimeout(function(){ renderPk(); },120); });
  $("u-kqc").onclick=function(){ q.value=""; if(ui.pk){ ui.pk.q=""; } $("u-ksin").classList.remove("has"); renderPk(); q.focus(); };
  $("u-kc").onclick=function(e){ var K=ui.pk; if(!K) return; var b=e.target.closest("[data-so],[data-fi]"); if(!b) return; haptic();
    if(b.hasAttribute("data-so")) K.sort=b.getAttribute("data-so"); else { var f=b.getAttribute("data-fi"); K.f[f]=!K.f[f]; }
    renderChips(); renderPk(); $("u-pk").scrollTo({top:0,behavior:"smooth"}); };
  $("u-kl").onclick=function(e){ var K=ui.pk; if(!K) return;
    var ly=e.target.closest("[data-ly]"); if(ly){ var id=ly.getAttribute("data-ly"); if(LAYON[id]){ if(Object.keys(LAYON).length<=1){ toast("Choisissez au moins un type de lieu"); return; } delete LAYON[id]; } else LAYON[id]=1; haptic(); renderLayerPk(); return; }
    var a=e.target.closest("[data-k]"); if(a){ var k=a.getAttribute("data-k");
      if(k==="all"){ if(K.s.m==="multi") return showLayersMap(); var L0=sortBy(pkList(),K.sort,K.s); if(!L0.length){ toast("Aucun lieu à afficher"); return; } openDet(K.s.id,{preset:L0,sel:0,center:K.center,total:K.total,offset:K.offset,all:1}); }
      else if(k==="more") pkMore(); else if(k==="moreall") pkAll(); return; }
    var ck=e.target.closest("[data-ck]"); if(ck){ var o=K.items[+ck.getAttribute("data-ck")]; if(!o) return; if(K.sel[o.key]) delete K.sel[o.key]; else K.sel[o.key]=1; haptic(); ck.closest(".k-row").classList.toggle("on",!!K.sel[o.key]); updBar(); return; }
    var r=e.target.closest(".k-row[data-i]"); if(r){ var o2=K.items[+r.getAttribute("data-i")]; if(!o2) return; var ks={}; ks[o2.key]=1; openDet(K.s.id,{preset:[o2],sel:0,center:o2.g||K.center,keys:ks,total:K.total,offset:K.offset}); }
  };
  $("u-kgo").onclick=function(){ var K=ui.pk; if(!K) return; if(K.s.m==="multi") return showLayersMap();
    var L0=sortBy(K.items.filter(function(o){ return K.sel[o.key]; }),K.sort,K.s); if(!L0.length) return; var ks={}; L0.forEach(function(o){ ks[o.key]=1; });
    openDet(K.s.id,{preset:L0,sel:0,center:K.center,keys:ks,total:K.total,offset:K.offset}); };
  $("u-pk").addEventListener("scroll",function(){ $("k-head").classList.toggle("sc",this.scrollTop>30); },{passive:true});
}
function openPk(s){
  closeBell();
  var K=ui.pk={s:s,items:[],sort:defSort(s),f:{},q:"",sel:{},total:0,offset:0,center:refPoint(),lc:{},ly:{}};
  setIco($("u-ke"),s.m==="multi"?"_carte":s.id,s.e); $("u-kt").textContent=s.m==="multi"?"Que voulez-vous voir ?":s.t; $("u-ks").innerHTML='<span class="u-sk" style="width:150px"></span>';
  var q=$("u-kq"); q.value=""; $("u-ksin").classList.remove("has"); q.placeholder=s.m==="wait"?"Rechercher une mairie, un quartier…":"Rechercher un lieu, une rue, une référence…";
  var pk=$("u-pk"); pk.classList.toggle("multi",s.m==="multi"); pk.scrollTop=0; $("k-head").classList.remove("sc");
  starPk(); renderChips();
  $("u-kl").innerHTML=s.m==="multi"?"":'<div class="k-sk"><div class="u-skr"></div><div class="u-skr"></div><div class="u-skr"></div><div class="u-skr"></div><div class="u-skr"></div></div>';
  pk.classList.add("on"); $("sgu").classList.add("pk-on"); updBar();
  loadPk(true);
  clearInterval(ui.pkTimer); if(s.live) ui.pkTimer=setInterval(function(){ if(!document.hidden&&ui.pk===K&&!ui.det) loadPk(false); },LIVE_MS);
}
function closePk(){ if(!ui.pk) return; ui.pk=null; clearInterval(ui.pkTimer); $("u-pk").classList.remove("on"); $("sgu").classList.remove("pk-on"); try{ $("u-kq").blur(); }catch(_){} }
function starPk(){ var K=ui.pk, b=$("u-kstar"); if(!K||!b) return; var on=isFavS(K.s.id); b.hidden=K.s.id==="_carte"; b.classList.toggle("on",on); b.innerHTML=on?IC.starf:IC.star; }
function renderChips(){
  var K=ui.pk, c=$("u-kc"); if(!K) return; var s=K.s;
  if(s.m==="multi"){ c.innerHTML=""; return; }
  var so=sorts(s), fi=FILTS[s.m]||[];
  c.innerHTML=fi.map(function(f){ return '<button type="button" class="k-chip f'+(K.f[f[0]]?" on":"")+'" data-fi="'+f[0]+'">'+(K.f[f[0]]?"✓ ":"")+esc(f[1])+'</button>'; }).join("")+(fi.length?'<span class="k-sep"></span>':'')+
    so.map(function(x){ return '<button type="button" class="k-chip'+(K.sort===x[0]?" on":"")+'" data-so="'+x[0]+'">'+esc(x[1])+'</button>'; }).join("");
}
function loadPk(first){
  var K=ui.pk; if(!K) return; var s=K.s, uNear=(ui.near&&POS)?POS:null;
  if(s.m==="multi") return loadLayerCounts(K);
  fetchItems(s,K.center,uNear,K).then(function(items){ if(ui.pk!==K) return; K.items=items; renderPk(); enrich(K.items,function(){ if(ui.pk===K) renderPk(); }); })
    .catch(function(e){ if(ui.pk!==K||(!first&&K.items.length)) return; $("u-ks").textContent="Momentanément indisponible"; $("u-kl").innerHTML=errHTML(e); var r=$("u-retry"); if(r) r.onclick=function(){ loadPk(true); }; });
}
function pkList(){ var K=ui.pk, q=norm(K.q).trim(), ws=q?q.split(/\s+/):[];
  return K.items.filter(function(o){ for(var f in K.f) if(K.f[f]&&!fOk(o,f)) return false; if(!ws.length) return true; var h=norm([o.t,o.street,o.num,o.city,o.ref,o.stat,groupKey(o)].join(" ")); return ws.every(function(w){ return h.indexOf(w)>=0; }); }); }
function extraLine(o,s){
  var a=[];
  if(s.m==="park"){ if(o.closed) a.push("Fermé"); else if(o.tot) a.push("sur "+fmt(o.tot)+" places"); }
  else if(s.m==="wait"){ if(o.val!=null) a.push("Ouvert · attente actuelle"); else if(o.stat) a.push(o.stat==="Ouvert"?"Ouvert":"Fermé en ce moment"); }
  else if(s.m==="gbfs"){ if(o.docks!=null) a.push(o.docks+" place"+(o.docks>1?"s":"")+" pour déposer"); }
  else if(s.m==="cam"){ a.push((CAMCAT[o.camc]||cap(o.camc||"Caméra"))+" · "+(camPrem()?"direct disponible":"🔒 Premium")); }
  else if(s.m==="traffic"){ a.push(o.stat||""); }
  else if(o.live){ a.push(o.live); }
  else { if(o.ref) a.push("Réf. "+o.ref); var kv=o.kv.filter(function(p){ return p[0]!=="État"&&String(p[1]).length<40; })[0]; if(kv) a.push(kv[0]+" : "+kv[1]); }
  return a.join(" · ");
}
function kRow(o,i,j){
  var K=ui.pk, s=K.s, title=o.gen&&o.street?o.street:o.t, ad=addrLine(o), sub=[ad!==title?ad:"",s.m==="status"&&o.stat?o.stat:""].filter(Boolean).join(" · "), ex=extraLine(o,s);
  return '<div class="k-row'+(K.sel[o.key]?" on":"")+'" style="--i:'+j+'" data-i="'+i+'" role="button" tabindex="0">'+vBox(o,s)+'<div class="k-m"><b>'+esc(title)+'</b>'+(sub?'<span>'+esc(sub)+'</span>':'')+(ex?'<em>'+esc(ex)+'</em>':'')+'</div>'+
    (o.km!=null?'<span class="k-d">'+dtxt(o.km)+'</span>':'')+'<button type="button" class="k-ck" data-ck="'+i+'" aria-label="Sélectionner"><i></i></button></div>';
}
function renderPk(){
  var K=ui.pk; if(!K) return; var s=K.s, uNear=(ui.near&&POS)?POS:null;
  if(s.m==="multi") return renderLayerPk();
  $("u-ks").innerHTML=headLine(s,K.items,K.total,uNear)+(uNear?"":" · autour du centre");
  var L0=pkList(), n=L0.length, idx={}; K.items.forEach(function(o,i){ idx[o.key]=i; });
  var sorted=sortBy(L0,K.sort,s), h='';
  h+='<button type="button" class="k-all" data-k="all"><span class="k-alli">'+IC.map+'</span><span class="k-allt"><b>'+(n===K.items.length?"Tout afficher sur la carte":"Afficher ces résultats sur la carte")+'</b><em>'+fmt(n)+' '+esc(s.u||"lieux")+(K.total>K.items.length&&n===K.items.length?" les plus proches sur "+fmt(K.total):"")+' · ou choisissez ci-dessous</em></span>'+CHEV+'</button>';
  var canAll=s.m!=="gbfs"&&s.m!=="cad"&&K.total>K.offset&&!K.q;
  var CAP=Math.min(K.total,10000), capTxt=K.total>10000?"les "+fmt(CAP)+" "+esc(s.u||"lieux")+" les plus proches":"les "+fmt(K.total)+" "+esc(s.u||"lieux");
  if(canAll) h+='<button type="button" class="u-more u-more-all" data-k="moreall">'+(K.busy?"Chargement… "+fmt(K.offset)+" / "+fmt(CAP):"Voir "+capTxt+" (liste et carte)")+'</button>';
  if(!n) h+='<div class="h-empty">'+(K.items.length?"Aucun résultat"+(K.q?" pour « "+esc(K.q.trim())+" »":" avec ces filtres")+".":"Aucun élément publié autour de ce point pour le moment.")+'</div>';
  if(K.sort==="street"){ var cur=null, j=0;
    sorted.forEach(function(o){ var g=groupKey(o); if(g!==cur){ cur=g; var cnt=sorted.filter(function(x){ return groupKey(x)===g; }).length; h+='<div class="k-gh"><b>'+esc(g)+'</b><span>'+cnt+'</span></div>'; } h+=kRow(o,idx[o.key],j++); }); }
  else sorted.slice(0,600).forEach(function(o,j){ h+=kRow(o,idx[o.key],j); });
  if(K.sort!=="street"&&sorted.length>600) h+='<div class="h-empty">+ '+fmt(sorted.length-600)+' autres '+esc(s.u||"lieux")+' : touchez « Tout afficher sur la carte » pour tous les voir</div>';
  if(canAll&&!K.busy) h+='<div class="u-more-row"><button type="button" class="u-more" data-k="more">Afficher 100 de plus</button><button type="button" class="u-more u-more-all" data-k="moreall">Tout afficher ('+fmt(CAP)+')</button></div>';
  $("u-kl").innerHTML=h; updBar();
}
function updBar(){
  var K=ui.pk, bar=$("u-kbar"), go=$("u-kgo"); if(!K){ bar.classList.remove("on"); return; }
  if(K.s.m==="multi"){ var n=Object.keys(LAYON).length; go.innerHTML=IC.map+' Afficher la carte · '+n+' type'+(n>1?'s':'')+' de lieux'; bar.classList.add("on"); return; }
  var k=Object.keys(K.sel).length; go.innerHTML=IC.map+' Voir '+(k>1?'ces '+k+' lieux':'ce lieu')+' sur la carte'; bar.classList.toggle("on",k>0);
}
function pkMore(){
  var K=ui.pk; if(!K) return; var s=K.s, b=document.querySelector('#u-kl [data-k="more"]'); if(b) b.textContent="Chargement…";
  records(s.id,{limit:100,offset:K.offset,near:K.center}).then(function(x){ if(ui.pk!==K) return; var more=normItems(s,x,(ui.near&&POS)?POS:null); more.forEach(function(o){ if(o.g) o.dc=distKm(K.center,o.g); });
    K.items=mergeItems(K.items,more,10000); K.offset+=(x.r.results||[]).length; renderPk(); enrich(K.items,function(){ if(ui.pk===K) renderPk(); }); }).catch(function(){ if(b) b.textContent="Réessayer"; });
}
/* charge TOUS les éléments du jeu (par pages de 100, plafond 10 000 de l'API) avant d'aller sur la carte */
function pkAll(){
  var K=ui.pk; if(!K||K.busy) return; var s=K.s; K.busy=1; renderPk();
  (function step(){
    if(ui.pk!==K){ return; }
    if(K.offset>=K.total||K.offset>=10000){ K.busy=0; renderPk(); enrich(K.items,function(){ if(ui.pk===K) renderPk(); }); try{ toast(fmt(K.items.length)+" "+(s.u||"lieux")+" chargés · touchez « Tout afficher sur la carte »"); }catch(_){} return; }
    records(s.id,{limit:100,offset:K.offset,near:K.center}).then(function(x){ if(ui.pk!==K) return; var rs=(x.r.results||[]); var more=normItems(s,x,(ui.near&&POS)?POS:null); more.forEach(function(o){ if(o.g) o.dc=distKm(K.center,o.g); });
      K.items=mergeItems(K.items,more,10000); K.offset+=rs.length; if(!rs.length) K.offset=K.total;
      var pb=document.querySelector('#u-kl [data-k="moreall"]'); if(pb) pb.textContent="Chargement… "+fmt(Math.min(K.offset,10000))+" / "+fmt(Math.min(K.total,10000)); setTimeout(step,40); })
    .catch(function(){ K.busy=0; renderPk(); try{ toast("Connexion interrompue · réessayez"); }catch(_){} });
  })();
}
/* carte de la ville : choix des types de lieux avant d'afficher la carte */
function loadLayerCounts(K){
  var uNear=(ui.near&&POS)?POS:null; renderLayerPk();
  LAYERS.forEach(function(l){
    if(l[0]==="_live"){ (function vc(n){ if(ui.pk!==K) return; var t=svcState("tram");
      if((t&&t.known)||n>=10){ K.lc[l[0]]=liveSub(); K.ly[l[0]]=[]; renderLayerPk(); } else setTimeout(function(){ vc(n+1); },1500); })(0); return; }
    loadLayer(l,K.center,uNear).then(function(a){ if(ui.pk!==K) return; K.ly[l[0]]=a; K.lc[l[0]]=layerSum(l[0],a); renderLayerPk(); }).catch(function(){ if(ui.pk!==K) return; K.lc[l[0]]="Momentanément indisponible"; renderLayerPk(); }); });
}
function layerSum(id,a){
  var n=a.length, far=0; a.forEach(function(o){ if(o.dc!=null&&o.dc>far) far=o.dc; });
  if(!n) return "Aucun à proximité";
  if(id==="velhop_gbfs"||id==="autopartage_gbfs"){ var b=0; a.forEach(function(o){ if(o.val>0) b+=o.val; }); return n+" "+agr(n,"station")+" · "+fmt(b)+" "+(id==="velhop_gbfs"?agr(b,"vélo disponible","vélos disponibles"):agr(b,"véhicule disponible","véhicules disponibles")); }
  if(id==="_cams") return n+" "+agr(n,"caméra")+" · "+(camPrem()?"direct inclus":"emplacements visibles, direct avec Premium");
  if(id==="_stops"){ var tq=0; try{ tq=(St&&St.quays&&St.quays.size)||0; }catch(_){} return n+" "+agr(n,"arrêt")+" à moins de "+dtxt(far)+(tq>n?" · "+fmt(tq)+" quais sur le réseau":""); }
  if(id==="prix-des-carburants-en-france-flux-instantane-v2"){ var pv=a.filter(function(o){ return o.val!=null; }).map(function(o){ return o.val; }); return n+" "+agr(n,"station")+(pv.length?" · gazole dès "+Math.min.apply(null,pv).toFixed(3).replace(".",",")+" €":""); }
  if(id==="_pr"){ var fp=0; a.forEach(function(o){ if(o.val>0&&!o.closed) fp+=o.val; }); return n+" "+agr(n,"parking-relais","parkings-relais")+" · "+fmt(fp)+" "+agr(fp,"place libre","places libres"); }
  if(id==="occupation-parkings-temps-reel"){ var f=0; a.forEach(function(o){ if(o.val>0&&!o.closed) f+=o.val; }); return n+" "+agr(n,"parking")+" · "+fmt(f)+" "+agr(f,"place libre","places libres"); }
  if(id==="duree-dattente-aux-mairies-en-temps-reel"){ var v=a.filter(function(o){ return o.val!=null; }).map(function(o){ return o.val; }); return n+" mairies · "+(v.length?"attente dès "+Math.round(Math.min.apply(null,v))+" min":"fermées en ce moment"); }
  return n+" dans un rayon de "+dtxt(far);
}
function renderLayerPk(){
  var K=ui.pk; if(!K) return; var uNear=(ui.near&&POS)?POS:null;
  $("u-ks").innerHTML=(uNear?'<i class="u-dot"></i>Autour de vous':"Autour du centre de Strasbourg")+" · cochez ce que vous voulez voir";
  $("u-kl").innerHTML='<div class="k-hint">Choisissez les lieux à afficher, puis ouvrez la carte. Vous pourrez encore changer les filtres sur la carte.</div>'+LAYERS.map(function(l,j){ var on=!!LAYON[l[0]], t=K.lc[l[0]];
    return '<div class="k-row k-ly'+(on?" on":"")+'" style="--i:'+j+'" data-ly="'+l[0]+'" role="checkbox" aria-checked="'+on+'" tabindex="0"><div class="u-v k-3d">'+icoHTML(l[0],l[1])+'</div><div class="k-m"><b>'+esc(l[2])+'</b><span>'+(t?esc(t):'<span class="u-sk" style="width:60%"></span>')+'</span></div><span class="k-ck"><i></i></span></div>'; }).join("");
  updBar();
}
function showLayersMap(){
  var K=ui.pk; if(!K) return; PR.layers=Object.keys(LAYON); savePrefs();
  var all=[], miss=false; LAYERS.forEach(function(l){ if(LAYON[l[0]]){ if(K.ly[l[0]]) all=all.concat(K.ly[l[0]]); else miss=true; } });
  all.sort(function(a,b){ return (a.dc==null?1e9:a.dc)-(b.dc==null?1e9:b.dc); });
  openDet("_carte",miss||!all.length?{direct:1,center:K.center}:{preset:all,sel:0,center:K.center,total:all.length});
}

/* ══════════ FICHE SERVICE (carte plein écran + tiroir) ══════════ */
function setMeta(p){ var d=$("sgu-dm"); if(d) d.innerHTML=p.map(function(x){ return '<span class="sgu-pill '+(x[1]||"")+'">'+x[0]+'</span>'; }).join(""); }
function openDet(id,ext){
  if(id==="_park"){ if(!ui.open) open(); pkOpen(); return; }
  if(!ui.open) open();
  ext=ext||{};
  var s=svById(id)||(id==="_carte"?CARTE:{id:id,t:ext.t||"Données de la ville",d:"",e:"🗂️",cc:"#0B0B0C",m:"gen",u:"éléments"});
  var media=noMap(s);
  if(!media&&s.m!=="cad"&&!ext.preset&&!ext.focus&&!ext.direct){ openPk(s); return; }
  closeBell();
  if(ext.focus&&ext.focus.stop&&s.m==="multi") LAYON._stops=1;
  var ctr=ext.center||(ext.focus?{lat:ext.focus.lat,lon:ext.focus.lon}:refPoint());
  ui.det={free:(s.m==="multi"&&!ext.focus),id:id,ext:ext,s:s,media:media,items:[],sel:-1,view:"card",center:ctr,zone:false,offset:ext.offset||0,total:ext.total||0,keys:ext.keys||null,preset:ext.preset||null,focus:ext.focus||null};
  var d=$("u-det"); d.classList.toggle("media",media); d.classList.toggle("multi",s.m==="multi"); d.classList.add("on"); $("sgu").classList.add("det-on"); if(s.m==="multi"){ renderLayers(); fltBadge(); }
  liveCounters(true);
  clearInterval(ui.detTimer); clearInterval(EPT); starUI();
  if(media){ $("u-mt").textContent=s.t; setMeta([]); $("sgu-dl").innerHTML='<div class="u-skr" style="height:180px"></div><div class="u-skr"></div><div class="u-skr"></div>'; $("sgu-db").scrollTop=0; }
  else {
    $("u-fti").innerHTML=esc(s.e+" "+s.t); setIco($("u-she"),s.m==="multi"?"_carte":s.id,s.e);
    $("u-sht").textContent=s.t; $("u-shs").innerHTML='<span class="u-sk" style="width:120px"></span>';
    $("u-segl").textContent=s.m==="cad"?"Liste par section":(s.m==="multi"?"Tous les services":"Liste par rue"); $("u-zone").classList.remove("on"); allBtn();
    setSegUI("card"); parkLive(); $("u-shb").innerHTML='<div class="u-skr"></div><div class="u-skr"></div>';
    setTimeout(function(){ mapInit(); layoutSheet(); snap("mid",true); loadDet(true); },30);
  }
  if(media) loadDet(true);
  if(s.live) ui.detTimer=setInterval(function(){ if(!document.hidden&&ui.det&&ui.det.id===id&&!ui.item) loadDet(false,true); },LIVE_MS);
}
function allBtn(){ var D=ui.det, b=$("u-all"); if(!b) return; var on=!!(D&&D.keys); b.classList.toggle("on",on); }
function closeDet(silent){
  if(!ui.det) return;
  closeItem(true);
  $("u-det").classList.remove("on"); $("sgu").classList.remove("det-on");
  clearInterval(ui.detTimer); clearInterval(EPT); clearInterval(ui.vt); live3dStop(); ui.det=null; ui.follow=false; followUI();
  setTimeout(function(){ if(!ui.det&&ui.map){ try{ ui.map.remove(); }catch(_){} ui.map=null; ui.layer=null; } },260);
}
function loadDet(first,bg){
  var D=ui.det; if(!D) return; var s=D.s, p;
  if(D.media){
    p=s.m==="meteo"?detMeteo():s.m==="air"?detAir():s.m==="cts"?detCts():s.m==="apod"?detApod():s.m==="epic"?detEpic():detSpacex();
    p.catch(function(e){ if(!bg&&ui.det===D){ $("sgu-dl").innerHTML=errHTML(e); bindRetry(); } });
    return;
  }
  if(first&&D.preset){ var pre=D.preset; D.preset=null; showItems(D,pre,true,false,Math.max(0,D.ext.sel||0)); return; }
  var near=D.center||refPoint(), uNear=(ui.near&&POS)?POS:null, H={};
  fetchItems(s,near,uNear,H).then(function(items){
    if(ui.det!==D) return;
    D.total=H.total||items.length; if(H.offset!=null) D.offset=H.offset;
    if(D.keys){ var f=items.filter(function(o){ return D.keys[o.key]; }); if(f.length) items=f; else if(bg) return; }
    showItems(D,items,first,bg,-1);
  }).catch(function(e){ if(ui.det!==D||bg) return; $("u-shs").textContent="Momentanément indisponible"; parkLive(); $("u-shb").innerHTML=errHTML(e); bindRetry(); });
}
function showItems(D,items,first,bg,selIdx){
  var s=D.s, uNear=(ui.near&&POS)?POS:null;
  var keep=D.sel>=0&&D.items[D.sel]?D.items[D.sel].key:null;
  if(s.m==="cad"&&!first&&!D.zone) items=mergeItems(D.items,items);
  if(selIdx<0) items=sortItems(items,uNear);
  if(first&&D.focus){ var F=D.focus, k=-1, bd=1e9;
    items.forEach(function(o,i){ if(F.stop&&o.stop===F.stop){ k=i; bd=0; } else if(k<0||bd>0){ if(o.g){ var dd=distKm(F,o.g); if(dd<bd&&dd<.08){ bd=dd; k=i; } } } });
    if(k<0&&F.label){ items.unshift({g:{lat:F.lat,lon:F.lon},t:String(F.label).split(",")[0],street:"",num:"",city:String(F.label).split(",").slice(1).join(",").trim(),kv:[],lv:"",vh:"📍",lbl:"",le:"📍",lyn:"Adresse recherchée",adr:1,key:"adr|"+F.lat+","+F.lon}); k=0; }
    if(k>=0){ keep=items[k].key; } }
  D.items=items; D.zone=false;
  var ni=keep?indexOfKey(D.items,keep):-1;
  D.sel=selIdx>=0&&first?Math.min(selIdx,D.items.length-1):(ni>=0?ni:(D.items.length?0:-1));
  if(D.free&&ni<0) D.sel=-1;
  D.loading=0; drawMarkers(!bg); renderSheet(); allBtn();
  if(first&&s.m!=="multi"&&D.items.length) fitSel();
  if((first||D.fitNext)&&D.items.length>1&&!D.focus&&(D.ext.all||s.m==="multi"||D.keys)){ D.fitNext=false; fitAll(); }
  else if(D.sel>=0&&!bg) focusSel(first);
  else if(first&&!D.items.length&&ui.map) ui.map.setView([D.center.lat,D.center.lon],15);
  enrich(D.items,function(){ if(ui.det===D){ renderSheet(); } });
}
function fitAll(){
  var D=ui.det; if(!ui.map||!D) return; var its=D.items.filter(function(o){ return o.g; });
  /* carte de la ville : on cadre la ville (≈ 7 km autour de vous ou de la place Kléber), les points plus lointains (caméras d'Alsace…) restent visibles en se déplaçant */
  if(D.s.m==="multi"){ var ref=(ui.near&&POS&&distKm(CENTER,POS)<25)?POS:CENTER, nr=its.filter(function(o){ return distKm(ref,o.g)<=7; }); if(nr.length>=3) its=nr; }
  var pts=its.map(function(o){ return [o.g.lat,o.g.lon]; }); if(!pts.length) return;
  var H=$("u-det").clientHeight, vis=sheetVisible();
  try{ ui.map.fitBounds(L.latLngBounds(pts),{paddingTopLeft:[40,D.s.m==="multi"?160:120],paddingBottomRight:[34,vis+24],maxZoom:16,animate:false}); }catch(_){}
}
function errHTML(e){ return '<div class="u-err"><b>Ce service ne répond pas pour le moment.</b><br><small>'+esc(e&&e.message||"")+'</small><br><button type="button" class="u-btn dark" id="u-retry" style="width:auto;flex:none;margin-top:12px">Réessayer</button></div>'; }
function bindRetry(){ var r=$("u-retry"); if(r) r.onclick=function(){ loadDet(false); }; }
function indexOfKey(a,k){ for(var i=0;i<a.length;i++) if(a[i].key===k) return i; return -1; }
function mergeItems(a,b,max){ var seen={}, out=[]; a.concat(b).forEach(function(o){ if(!seen[o.key]){ seen[o.key]=1; out.push(o); } }); return out.slice(-(max||400)); }
function sortItems(items,uNear){
  var s=ui.det&&ui.det.s;
  if(s&&s.m==="wait") return items.slice().sort(function(a,b){ var A=a.val==null?(a.closed?2e9:1e9):a.val, B=b.val==null?(b.closed?2e9:1e9):b.val; return A-B||String(a.t).localeCompare(String(b.t),"fr"); });
  if(uNear) return items.slice().sort(function(a,b){ return (a.km==null?1e9:a.km)-(b.km==null?1e9:b.km); });
  if(s&&s.m!=="cad") return items.slice().sort(function(a,b){ return (a.dc==null?1e9:a.dc)-(b.dc==null?1e9:b.dc); });
  return items;
}
/* cadastre : parcelles autour d'un point, et parcelle exacte sous le doigt */
function cadAround(c,uNear,H){
  return meta("parcelles_cadastrales").then(function(m){
    /* le jeu data.strasbourg.eu ne publie plus geo_point_2d (seulement geo_shape) : repli sur la forme */
    var gp=geoField(m,"geo_point_2d")||geoField(m,"geo_shape"); if(!gp) throw new Error("Données de géométrie absentes");
    return records("parcelles_cadastrales",{limit:100,where:"within_distance("+gp+", geom'POINT("+c.lon+" "+c.lat+")', 160m)",near:c}).then(function(x){ if(H) H.total=x.r.total_count||0; return normCad(svById("parcelles_cadastrales"),x,uNear); });
  });
}
function cadAt(ll){
  var D=ui.det; if(!D) return; toast("Identification de la parcelle…");
  meta("parcelles_cadastrales").then(function(m){
    var gs=geoField(m,"geo_shape"), gp=geoField(m,"geo_point_2d")||gs, pt="geom'POINT("+ll.lng+" "+ll.lat+")'";
    var q1=gs?records("parcelles_cadastrales",{limit:1,where:"intersects("+gs+", "+pt+")"}):Promise.reject();
    return q1.then(function(x){ if(!(x.r.results||[]).length) throw new Error("none"); return x; })
      .catch(function(){ return records("parcelles_cadastrales",{limit:1,where:"within_distance("+gp+", "+pt+", 40m)",near:{lat:ll.lat,lon:ll.lng}}); });
  }).then(function(x){
    if(ui.det!==D) return;
    var it=normCad(D.s,x,(ui.near&&POS)?POS:null); if(!it.length){ toast("Aucune parcelle à cet endroit"); return; }
    var o=it[0], k=indexOfKey(D.items,o.key);
    if(k<0){ D.items.push(o); k=D.items.length-1; }
    D.sel=k; drawMarkers(false); setSegUI("card"); D.view="card"; snap("mid"); renderSheet(); focusSel(false); haptic();
    enrich([o],function(){ if(ui.det===D) renderSheet(); });
    $("u-toast").classList.remove("on");
  }).catch(function(){ toast("Parcelle introuvable ici"); });
}

/* ── carte plein écran ── */
function mapInit(){
  if(typeof L==="undefined") return;
  if(ui.map){ try{ ui.map.remove(); }catch(_){} }
  var c=ui.det.center||CENTER;
  ui.map=L.map($("u-map"),{zoomControl:false,attributionControl:false,maxZoom:20,preferCanvas:false,zoomSnap:.25}).setView([c.lat,c.lon],ui.det.s.m==="cad"?18:14);
  tiles(ui.map); ui.layer=L.layerGroup().addTo(ui.map);
  var moved=false;
  ui.map.on("dragstart",function(){ moved=true; if(ui.follow){ ui.follow=false; followUI(); } if(ui.det&&ui.det.vfol){ ui.det.vfol=false; if(ui.det.vsel) renderSheet(); } });
  ui.map.on("moveend",function(){
    if(!ui.det||!moved) return; moved=false;
    if(ui.det.s.m==="cad"){ if(ui.map.getZoom()>=16){ clearTimeout(ui.cadT); ui.cadT=setTimeout(function(){ var cc=ui.map.getCenter(); ui.det.center={lat:cc.lat,lon:cc.lng}; loadDet(false,true); },450); } }
    else if(!ui.det.keys&&(ui.det.s.m==="multi"||(ui.det.s.m!=="gbfs"&&ui.det.total>100))) $("u-zone").classList.add("on");
  });
  ui.map.on("click",function(e){ if(ui.det&&ui.det.s.m==="cad") cadAt(e.latlng); });
  ui.map.on("zoomend",function(){ if(ui.det&&ui.det.vm) vehTick(); });
  setTimeout(function(){ try{ ui.map.invalidateSize(); }catch(_){} },260);
  vehInit();
  try{ rpInit(); }catch(_){}
}
/* couleur d'un élément = son état réel (vert / orange / rouge), jamais la couleur de sélection */
function itemCol(o,D){ return o.lv?COL2[o.lv]:(D&&D.s&&D.s.m==="traffic"?"#8E8E93":(D&&D.s&&D.s.cc)||"#0B0B0C"); }
function drawMarkers(anim){
  var D=ui.det; if(!ui.layer||!D) return; ui.layer.clearLayers(); D.mk=[]; D.meMk=null; D.acc=null; D.cs=null;
  if(POS){ if(POS.acc&&POS.acc<1500) D.acc=L.circle([POS.lat,POS.lon],{radius:POS.acc,color:"#C8102E",weight:1,opacity:.35,fillColor:"#C8102E",fillOpacity:.07,interactive:false}).addTo(ui.layer);
    D.meMk=L.marker([POS.lat,POS.lon],{icon:L.divIcon({className:"u-dv",iconSize:[18,18],iconAnchor:[9,9],html:'<div class="u-me"></div>'}),interactive:false,zIndexOffset:2000}).addTo(ui.layer); }
  D.items.forEach(function(o,i){
    var on=i===D.sel, col=itemCol(o,D);
    if(o.shape&&(o.line||o.cad)){
      var st=o.cad?{color:on?"#C8102E":"#0B0B0C",weight:on?3:1.1,opacity:on?1:.55,fillColor:on?"#C8102E":"#0B0B0C",fillOpacity:on?.18:.03}:{color:col,weight:on?7:4,opacity:on?1:.8,fillOpacity:.12};
      if(on&&!o.cad) D.cs=L.geoJSON(o.shape,{style:{color:"#ffffff",weight:13,opacity:.95},interactive:false}).addTo(ui.layer);
      var gj=L.geoJSON(o.shape,{style:st}).addTo(ui.layer); gj.on("click",function(ev){ if(ev.originalEvent) L.DomEvent.stop(ev); select(i,true); }); D.mk[i]=gj;
      return;
    }
    if(!o.g) return;
    if(o.stop&&D.so&&LAYON._stops) return;
    if(o.stop){ var cm=L.circleMarker([o.g.lat,o.g.lon],stopStyle(o,on)).addTo(ui.layer); cm.on("click",function(ev){ if(ev&&ev.originalEvent) L.DomEvent.stop(ev); select(i,true); }); D.mk[i]=cm; return; }
    var mk=L.marker([o.g.lat,o.g.lon],{icon:pinIcon(o.le?(o.lv?COL2[o.lv]:"#0B0B0C"):col,o.lbl,on,anim?Math.min(i*9,520):0,!anim,o.le),zIndexOffset:on?1000:0}).addTo(ui.layer);
    mk.on("click",function(){ select(i,true); }); D.mk[i]=mk;
  });
}
function stopStyle(o,on){ var tr=!!o.tram; return on?{radius:tr?11:10,color:"#fff",weight:3,fillColor:"#C8102E",fillOpacity:1}:{radius:tr?7.5:6,color:"#E2001A",weight:tr?2.6:2,fillColor:tr?"#ffffff":"#0B0B0C",fillOpacity:.97}; }
function markSel(){
  var D=ui.det; if(!D||!D.mk) return; if(D.so) stopsOv(); if(D.cs){ try{ ui.layer.removeLayer(D.cs); }catch(_){} D.cs=null; }
  D.items.forEach(function(o,i){ var m=D.mk[i]; if(!m) return; var on=i===D.sel;
    if(m.getElement){ var el=m.getElement(); if(el){ var p=el.querySelector(".u-pin"); if(p){ p.classList.toggle("on",on); p.classList.add("noanim"); } } m.setZIndexOffset(on?1000:0); }
    else if(m.setStyle&&o.stop){ m.setStyle(stopStyle(o,on)); if(on&&m.bringToFront) m.bringToFront(); }
    else if(m.setStyle){ var col=itemCol(o,D); m.setStyle(o.cad?{color:on?"#C8102E":"#0B0B0C",weight:on?3:1.1,opacity:on?1:.55,fillColor:on?"#C8102E":"#0B0B0C",fillOpacity:on?.18:.03}:{color:col,weight:on?7:4,opacity:on?1:.8});
      if(on&&!o.cad&&o.shape){ try{ D.cs=L.geoJSON(o.shape,{style:{color:"#ffffff",weight:13,opacity:.95},interactive:false}).addTo(ui.layer); }catch(_){} }
      if(on&&m.bringToFront) m.bringToFront(); } });
}
function select(i,fromMap){
  var D=ui.det; if(!D||!D.items[i]) return; D.sel=i; D.free=false; if(D.vsel){ D.vsel=null; D.vfol=false; if(D.vm) D.vm.forEach(function(m){ var el=m.getElement&&m.getElement(); if(el) el.classList.remove("u-vsel"); }); drawTramLines(); drawVehRoute(); } markSel(); haptic();
  if(D.view!=="card"){ setView("card",false); } else renderSheet();
  fitSel();
  focusSel(false);
}
/* centre la carte sur un point en tenant compte du tiroir (le point reste visible au-dessus) */
function centerOn(lat,lon,z,anim){
  if(!ui.map) return; var H=$("u-det").clientHeight, vis=H-sheetVisible(); z=z||ui.map.getZoom();
  var pt=ui.map.project([lat,lon],z).add([0,(H/2)-(vis/2)-20]);
  ui.map.setView(ui.map.unproject(pt,z),z,{animate:anim!==false});
}
function focusSel(first){
  var D=ui.det; if(!ui.map||!D) return; var o=D.items[D.sel]; if(!o) return;
  var H=$("u-det").clientHeight, vis=H-sheetVisible();
  if(o.shape&&(o.line||o.cad)){ try{ var b=L.geoJSON(o.shape).getBounds(); ui.map.fitBounds(b,{paddingTopLeft:[40,90],paddingBottomRight:[40,H-vis+30],maxZoom:o.cad?19:17,animate:!first}); return; }catch(_){} }
  if(!o.g) return; centerOn(o.g.lat,o.g.lon,Math.max(ui.map.getZoom(),first?15.5:16),!first);
}
/* ── GPS : me localiser puis suivre ma position en direct ── */
function followUI(){ var b=$("u-dme"); if(b) b.classList.toggle("on",!!ui.follow); }
function followToggle(){
  if(ui.follow){ ui.follow=false; followUI(); toast("Suivi de position arrêté"); return; }
  var b=$("u-dme"); if(b) b.classList.add("busy");
  locate(true).then(function(p){ if(b) b.classList.remove("busy");
    if(!p){ toast("Position indisponible - activez la localisation"); return; }
    POS=p; if(!ui.near){ ui.near=true; ui.nearOff=false; nearUI(); }
    ui.follow=true; followUI(); haptic();
    var D=ui.det; if(!D||!ui.map) return;
    drawMarkers(false); markSel(); centerOn(p.lat,p.lon,Math.max(ui.map.getZoom(),16),true);
    toast(p.acc?"Vous êtes ici · précision "+Math.round(p.acc)+" m":"Vous êtes ici");
  });
}

/* ── tiroir (carte ↔ liste) ── */
var SH={y:0,snaps:{}};
function layoutSheet(){
  var det=$("u-det"), sh=$("u-sheet"), H=det.clientHeight, top=72;
  sh.style.height=(H-top)+"px";
  var mu=!!(ui.det&&ui.det.s.m==="multi"), peek=mu?Math.max(252,Math.min(Math.round(H*.34),300)):Math.max(280,Math.min(Math.round(H*.4),380));
  sh.classList.toggle("mu",mu); sh.classList.add("cp");
  SH.snaps={exp:0,mid:H-top-peek,low:H-top-(mu?118:148)}; SH.H=H; SH.top=top; if(!SH.snaps[SH.cur]&&SH.snaps[SH.cur]!==0) SH.cur="mid";
  setY(SH.snaps[SH.cur||"mid"],false);
}
function sheetVisible(){ return (SH.H||0)-SH.top-SH.y; }
/* carte de la ville : à la sélection d'un point ou d'un véhicule, le tiroir monte juste ce qu'il faut pour montrer la fiche (façon Uber) */
function fitSel(){
  var D=ui.det; if(!D||D.view!=="card"||SH.cur==="exp"||!SH.H||D.media) return;
  var b=$("u-shb"), el=b&&(b.querySelector(".u-sel")||b.lastElementChild); if(!el) return;
  var need=el.offsetTop+el.offsetHeight+18, mid=SH.H-SH.top-SH.snaps.mid, vis=Math.max(mid,Math.min(need,Math.round(SH.H*.78)));
  if(vis<=mid+4){ if(SH.cur!=="mid") snap("mid"); return; }
  SH.snaps.sel=SH.H-SH.top-vis; snap("sel");
}
function unfitSel(){ if(SH.snaps&&SH.snaps.sel!=null){ delete SH.snaps.sel; if(SH.cur==="sel") snap("mid"); } }
function setY(y,anim){ var sh=$("u-sheet"); SH.y=y; sh.classList.toggle("drag",!anim); sh.style.transform="translate3d(0,"+y+"px,0)"; sh.classList.toggle("exp",y<=2);
  var v=sheetVisible()+14, me=$("u-dme"), al=$("u-all"), fl=$("u-dflt"), tp=$("u-fltip"); if(me){ me.style.bottom=v+"px"; me.classList.toggle("hide",y<=2); } if(al){ al.style.bottom=v+"px"; al.classList.toggle("hide",y<=2); }
  if(fl){ fl.style.bottom=(v+60)+"px"; fl.classList.toggle("hide",y<=2); } if(tp){ tp.style.bottom=(v+69)+"px"; }
  var rb=$("u-drep"); if(rb){ var mu=ui.det&&ui.det.s.m==="multi"; rb.style.bottom=(v+(mu?122:60))+"px"; rb.classList.toggle("hide",y<=2); } }
function snap(name,instant){ SH.cur=name; setY(SH.snaps[name]||0,!instant); }
function setSegUI(v){ var bs=document.querySelectorAll("#u-seg button"); for(var i=0;i<bs.length;i++) bs[i].classList.toggle("on",bs[i].getAttribute("data-v")===v); }
function setView(v,fromSeg){ var D=ui.det; if(!D) return; D.view=v; setSegUI(v); if(v==="list") snap("exp"); else if(SH.cur==="exp") snap("mid"); renderSheet(); if(v==="card") setTimeout(function(){ focusSel(false); },210); }
function sheetDrag(){
  var sh=$("u-sheet"), st=null, justDragged=false;
  sh.addEventListener("pointerdown",function(e){
    if(e.button>0) return; var inBody=!!e.target.closest("#u-shb");
    if(inBody&&sh.classList.contains("exp")) return;
    st={y0:e.clientY,yS:SH.y,id:e.pointerId,on:false,h:[[e.timeStamp,SH.y]]};
  });
  sh.addEventListener("pointermove",function(e){
    if(!st) return; var dy=e.clientY-st.y0;
    if(!st.on){ if(Math.abs(dy)<7) return; st.on=true; try{ sh.setPointerCapture(st.id); }catch(_){} }
    var y=st.yS+dy, lo=SH.snaps.low; if(y<0) y=-rb(-y); if(y>lo) y=lo+rb(y-lo);
    setY(y,false); st.h.push([e.timeStamp,y]); if(st.h.length>6) st.h.shift();
  });
  function rb(o){ return (o*300*.55)/(300+.55*o); }
  function end(){
    if(!st) return; var s=st; st=null; if(!s.on) return; justDragged=true; setTimeout(function(){ justDragged=false; },60);
    var a=s.h[0], b=s.h[s.h.length-1], v=(b[1]-a[1])/Math.max(1,b[0]-a[0]), proj=b[1]+v*.99/(1-.99)*1;
    var best="mid",bd=1e9; for(var k in SH.snaps){ var dd=Math.abs(SH.snaps[k]-proj); if(dd<bd){ bd=dd; best=k; } }
    snap(best);
    /* v8 : tirer la fiche vers le haut = l'agrandir pour LIRE, jamais changer de page.
       On change d'onglet uniquement en touchant « Sur la carte » / « Liste par rue ». */
  }
  sh.addEventListener("pointerup",end); sh.addEventListener("pointercancel",end);
  sh.addEventListener("click",function(e){ if(justDragged){ e.stopPropagation(); e.preventDefault(); } },true);
}
/* accord au singulier (1 tronçon, 1 lieu, 1 parking…) */
function unitN(n,u){ u=String(u||""); if(n>1) return u; var w=u.split(" "), f=w[0]; if(/^(bus|prix|fois|cas|gaz)$/i.test(f)) return u; if(/(eaux|ieux)$/i.test(f)) f=f.replace(/x$/,""); else if(/s$/i.test(f)) f=f.slice(0,-1); w[0]=f; return w.join(" "); }
function sheetHead(){ var D=ui.det; if(!D) return; var h=headLine(D.s,D.items,D.total,(ui.near&&POS)?POS:null);
  $("u-shs").innerHTML=h+(D.s.m==="multi"?" · touchez un point":""); }
/* les compteurs trams/bus vivent dans l'en-tête du tiroir ; sur la carte de la ville ils passent SOUS la fiche ouverte */
function parkLive(){ var w=$("u-live2"), g=$("u-grabz"); if(w&&g&&w.parentNode!==g) g.appendChild(w); }
function dockLive(b){ var w=$("u-live2"), sl=b.querySelector("#u-lslot"); if(w&&sl) sl.appendChild(w); }
function renderSheet(){
  var D=ui.det; if(!D||D.media) return; sheetHead();
  var b=$("u-shb"); parkLive();
  var map=D.s.m==="multi"&&D.view==="card", slot='<div id="u-lslot" class="u-lslot"></div>';
  if(!D.items.length&&!D.vsel){ b.innerHTML=(map?slot:"")+quickHTML()+'<div class="u-err">'+(D.s.m==="multi"&&LAYON._live?"Touchez un tram ou un bus pour le suivre en direct.":D.s.m==="cad"?"Touchez la carte à l'endroit voulu pour identifier la parcelle.":"Aucun élément publié dans cette zone.")+'</div>'; if(map) dockLive(b); return; }
  if(D.view==="card"&&!D.vsel&&D.free&&D.s.m==="multi"){
    var nL=LAYERS.filter(function(l){ return l[0]!=="_live"; }).length;
    b.innerHTML=slot+'<button type="button" class="u-arr" data-a="expand"><span class="u-arrc"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 15 12 9 18 15"/></svg></span><span class="u-arrt"><b>Tous les services</b><small>Glissez vers le haut · '+nL+' services : parkings, caméras, Vélhop, mairies…</small></span></button>'+
      '<p class="u-arrh">Touchez un point sur la carte pour voir ses infos en direct.</p>';
    dockLive(b); b.onclick=function(ev){ var x=ev.target.closest("[data-a=expand]"); if(x){ haptic(); setView("list"); } }; return; }
  if(D.view==="card"&&D.vsel){ b.innerHTML=vehCard()+(map?slot:"")+quickHTML(); }
  else if(D.view==="card"){ b.innerHTML=selCard(D.items[D.sel]||D.items[0])+(map?slot:"")+quickHTML(); var cur=D.items[D.sel]||D.items[0]; if(cur&&cur.stop) fillDep(cur,$("u-dep")); }
  else b.innerHTML=listHTML();
  if(map) dockLive(b);
  b.onclick=function(e){
    var qb=e.target.closest("[data-qk]"); if(qb){ quickPick(qb.getAttribute("data-qk")); return; }
    var a=e.target.closest("[data-a]"); if(a){ var k=a.getAttribute("data-a"), o=D.items[D.sel];
      if(k==="vfollow"){ D.vfol=!D.vfol; haptic(); if(D.vfol){ var vm=D.vm&&D.vm.get(D.vsel); if(vm){ var ll=vm.getLatLng(); centerOn(ll.lat,ll.lng,Math.max(ui.map.getZoom(),16),true); } toast("Suivi du véhicule en direct"); } renderSheet(); return; }
      if(k==="vclose"){ D.vsel=null; D.vfol=false; if(D.vm) D.vm.forEach(function(m){ var el=m.getElement&&m.getElement(); if(el) el.classList.remove("u-vsel"); }); renderSheet(); unfitSel(); drawTramLines(); drawVehRoute(); return; }
      if(k==="apx"){ D.apx=!D.apx; renderSheet(); fitSel(); return; }
      if(k==="cam"&&o){ openCam(o); return; }
      if(k==="go"&&o) navTo(o); else if(k==="more"&&o) openItem(o); else if(k==="fav"&&o){ toggleFavP(o); starUI(); } else if(k==="prev"){ select((D.sel-1+D.items.length)%D.items.length); } else if(k==="next"){ select((D.sel+1)%D.items.length); } else if(k==="load") loadMore(); return; }
    var ct=e.target.closest("[data-cat]"); if(ct){ catPick(ct.getAttribute("data-cat")); return; }
    var it=e.target.closest("[data-i]"); if(it){ D.sel=+it.getAttribute("data-i"); D.free=false; markSel(); setView("card"); }
  };
  var f=$("u-flt"); if(f){ f.value=D.flt||""; f.oninput=function(){ D.flt=f.value; filterList(); }; if(D.flt) filterList(); }
  if(D.view==="list"){ var on=b.querySelector(".u-it.on"); if(on&&!D.flt) setTimeout(function(){ try{ on.scrollIntoView({block:"center"}); }catch(_){} },30); }
}
function vBox(o,s){ var K=window.SGLineKey, f=window.SGIcon, lk=K&&f&&!o.cad&&(K[o.ly||s.id]||K[s.id]);
  if(lk&&!o.vh) return '<div class="u-v u-vl '+(o.lv||"")+'">'+f(lk)+'</div>';   /* v9 · même pictogramme vectoriel que l'accueil (plus d'émoji dans les listes) */
  return '<div class="u-v '+(o.lv||"")+'">'+(o.vh&&!o.cad&&!(o.le&&!o.lbl&&o.vh==="🚏")?o.vh:'<span style="font-size:24px">'+(o.cad?"📐":(o.le||s.e))+'</span>')+'</div>'; }
function addrLine(o){ var a=[(o.num?o.num+" ":"")+(o.num?(o.street||""):cap(o.street||"")),o.city].filter(function(x){ return x&&x.trim(); }).join(", "); return a; }
/* ══════════ AUTOPARTAGE : fiche dédiée ══════════ */
function apState(o){
  if(!o.on) return ["Hors service","bad"]; if(o.val==null) return ["Disponibilité inconnue",""];
  if(o.val<=0) return ["Aucune voiture libre","bad"]; return [o.val+" "+agr(o.val,"voiture disponible","voitures disponibles"),o.lv];
}
function apMeter(o){
  var n=o.val==null?0:Math.max(0,o.val), c=o.cap||n; if(!c) return "";
  var lab=n+" "+agr(n,"voiture disponible","voitures disponibles")+" sur "+c;
  if(c<=10){ var h=""; for(var i=0;i<c;i++) h+='<i class="'+(i<n?"on":(o.out&&i<n+o.out?"out":""))+'"></i>'; return '<div class="u-apm '+(o.on?o.lv:"bad")+'" role="img" aria-label="'+esc(lab)+'">'+h+'</div>'; }
  return '<div class="u-apm bar '+(o.on?o.lv:"bad")+'" role="img" aria-label="'+esc(lab)+'"><i style="width:'+Math.min(100,Math.round(n/c*100))+'%"></i></div>';
}
function apIntro(){ return "Une voiture partagée, en libre-service : on la réserve, on roule le temps dont on a besoin, puis on la rend à sa station. Pas besoin d'en posséder une."; }
function apCard(o){
  var D=ui.det, fv=isFavP(o), st=apState(o), ad=addrLine(o), sub=[ad,o.km!=null?dtxt(o.km)+" de vous":""].filter(Boolean).join(" · ");
  var tiles=[[o.val!=null?o.val:"–","Disponibles",o.on?o.lv:"bad"],[o.out!=null?o.out:"–","Absentes",""],[o.cap!=null?o.cap:"–","Capacité",""]];
  return '<div class="u-sel u-apc"><div class="u-aph">'+(D.s.m==="multi"?'<span class="u-apt"><i class="u-api u-3d">'+icoHTML("autopartage_gbfs","🚗")+'</i>Autopartage</span>':'<span class="u-apt">Station</span>')+'<em class="u-aps '+st[1]+'"><i class="u-dot"></i>'+esc(st[0])+'</em></div>'+
    '<div class="u-selt"><div style="min-width:0;flex:1"><b>'+esc(o.t)+'</b>'+(sub?'<span>'+esc(sub)+'</span>':'')+'</div>'+
      '<button type="button" class="u-star u-cstar'+(fv?" on":"")+'" data-a="fav" aria-label="Favori">'+(fv?IC.starf:IC.star)+'</button></div>'+
    apMeter(o)+
    '<div class="u-apk">'+tiles.map(function(t){ return '<div class="'+t[2]+'"><b>'+esc(String(t[0]))+'</b><span>'+t[1]+'</span></div>'; }).join("")+'</div>'+
    '<button type="button" class="u-apq'+(D.apx?" on":"")+'" data-a="apx" aria-expanded="'+(D.apx?"true":"false")+'"><span>Autopartage, c\'est quoi ?</span><i>'+IC.next+'</i></button>'+
    (D.apx?'<p class="u-apx">'+esc(apIntro())+' Touchez « Détails » pour le mode d\'emploi complet.</p>':'')+
    '<div class="u-sela"><button type="button" class="u-btn dark" data-a="go">'+IC.nav+' Y aller</button><button type="button" class="u-btn" data-a="more">Détails</button></div>'+
    (o.url?'<div class="u-sela"><a class="u-btn u-apr" href="'+esc(o.url)+'" target="_blank" rel="noopener">Réserver une voiture</a></div>':'')+
    (D.items.length>1?'<div class="u-sela u-pager"><button type="button" class="u-btn" data-a="prev" aria-label="Précédent">'+IC.prev+'</button><span class="u-nav">'+(D.sel+1)+' / '+D.items.length+'</span><button type="button" class="u-btn" data-a="next" aria-label="Suivant">'+IC.next+'</button></div>':'')+'</div>';
}
/* page « Détails » : mode d'emploi + composition de la station (aucune donnée inventée : texte général + valeurs du flux) */
function apExplain(o){
  var h='<div class="u-ih">L\'autopartage, c\'est quoi ?</div><div class="u-apex"><p>'+esc(apIntro())+' Les voitures sont accessibles à toute heure depuis des stations réparties dans la ville, pour quelques heures ou quelques jours.</p>'+
    '<ol class="u-aps4">'+[["Choisir une station","Repérez une station proche où une voiture est disponible (le chiffre en couleur)."],["Réserver","Réservez le créneau voulu avant de partir."],["Ouvrir et rouler","Déverrouillez la voiture avec votre abonnement, puis partez."],["Rendre la voiture","Garez-la à sa place de station avant la fin de votre réservation."]]
      .map(function(x,i){ return '<li><b>'+(i+1)+'</b><div><strong>'+x[0]+'</strong><span>'+x[1]+'</span></div></li>'; }).join("")+'</ol>'+
    '<div class="u-apn2"><b>Bon à savoir</b><ul><li>Le tarif dépend en général de la durée et de la distance, assurance, entretien et carburant compris.</li><li>En général, la voiture se rend à la station où on l\'a prise.</li><li>« Disponibles » : voitures libres à cet instant. « Absentes » : voitures actuellement sorties de la station (en location ou réservées).</li></ul></div></div>';
  if(o.types&&o.types.length){ h+='<div class="u-ih">Voitures à cette station</div>'+o.types.map(function(t){ var nm=t.n||"Véhicule", pr=PROP[t.prop]||"", sub=[pr,t.seats?t.seats+" places":""].filter(Boolean).join(" · ");
    return '<div class="u-irow"><i>🚗</i><div><u>'+esc(nm)+(sub?" · "+esc(sub):"")+'</u><em>'+t.count+" "+agr(t.count,"disponible","disponibles")+'</em></div></div>'; }).join(""); }
  return h;
}
/* ══════════ FICHE DE SÉLECTION « RICHE » (v5) ══════════
   Lit les champs réels de l'enregistrement (statut temps réel, ouverture, horaires du jour,
   fréquentation, places, attente) et les traduit en clair. Rien n'est inventé :
   un bloc n'apparaît que si la donnée existe dans l'enregistrement. */
var RT_FREQ={GREEN:["Affluence faible","ok",1],ORANGE:["Affluence moyenne","warn",2],YELLOW:["Affluence moyenne","warn",2],RED:["Affluence forte","bad",3],BLACK:["Fermé","bad",0],GREY:["Mesure indisponible","",0],GRAY:["Mesure indisponible","",0]};
var RT_PARK={GREEN:["Places disponibles","ok",1],ORANGE:["Presque complet","warn",2],YELLOW:["Presque complet","warn",2],RED:["Complet","bad",3],BLACK:["Fermé","bad",0]};
function rcField(r,rx){ for(var k in r){ if(Object.prototype.hasOwnProperty.call(r,k)&&rx.test(k)) return k; } return null; }
function rcHM(h,m){ return h+" h"+(m?" "+(m<10?"0":"")+m:""); }
function rcSched(r){
  var k=rcField(r,/^(day_?schedule|horaires?_?(du_?)?jour|schedule)$/i); if(!k) return null; var v=r[k];
  if(typeof v==="string"){ try{ v=JSON.parse(v); }catch(_){ return null; } }
  if(!Array.isArray(v)||!v.length) return null;
  var sl=v.map(function(x){ if(!x||x.openingHour==null||x.closingHour==null) return null; return {o:x.openingHour*60+(x.openingMinute||0),c:x.closingHour*60+(x.closingMinute||0),t:rcHM(x.openingHour,x.openingMinute||0)+" – "+rcHM(x.closingHour,x.closingMinute||0)}; }).filter(Boolean);
  if(!sl.length) return null; sl.sort(function(a,b){ return a.o-b.o; });
  var d=new Date(), now=d.getHours()*60+d.getMinutes(), cur=null, nxt=null;
  sl.forEach(function(s){ if(now>=s.o&&now<s.c) cur=s; else if(s.o>now&&!nxt) nxt=s; });
  var fm=function(mn){ return rcHM(Math.floor(mn/60),mn%60); };
  return {txt:sl.map(function(s){ return s.t; }).join(" · "),open:!!cur,next:cur?"Ferme à "+fm(cur.c):(nxt?"Ouvre à "+fm(nxt.o):"Fermé pour aujourd'hui")};
}
function rcInfo(o,s){
  var r=o.r||{}, I={state:null,hero:null,sched:rcSched(r),rows:[]};
  var rtk=rcField(r,/^real_?time_?status$/i), rt=rtk?String(r[rtk]||"").toUpperCase():"";
  var ok=rcField(r,/^is_?open$/i), isOpen=ok!=null&&r[ok]!=null&&r[ok]!==""?(r[ok]===1||r[ok]===true||/^(1|true|oui)$/i.test(String(r[ok]))):null;
  var occk=rcField(r,/^(occupation|frequentation|nb_?personnes|affluence_?nb|presence)$/i), occ=occk!=null&&r[occk]!==""&&r[occk]!=null&&isFinite(+r[occk])?+r[occk]:null;
  if(o.closed) isOpen=false;
  if(s.m==="park"){
    var rp=RT_PARK[rt];
    I.state=o.closed?["Fermé","bad"]:(rp?[rp[0],rp[1]]:(o.stat?[o.stat,o.lv||""]:null));
    if(o.val!=null&&!o.closed) I.hero={n:o.val,u:o.val<=1?"place libre":"places libres",cap:o.tot?"sur "+fmt(o.tot)+" places":"",lv:o.lv,meter:o.tot?Math.max(0,Math.min(1,1-o.val/o.tot)):null,ml:o.tot?Math.round((1-o.val/o.tot)*100)+" % occupé":""};
  } else if(s.m==="wait"){
    I.state=isOpen===false||o.closed?["Fermé","bad"]:(isOpen?["Ouvert","ok"]:(o.stat?[o.stat,o.lv||""]:null));
    if(o.val!=null) I.hero={n:Math.round(o.val),u:"min d'attente",cap:"en ce moment",lv:o.lv,meter:null};
  } else if(s.m==="traffic"){
    I.state=o.stat?[o.stat,o.lv||""]:null;
  } else if(s.m==="status"){
    I.state=o.stat?[o.stat,o.lv||""]:null;
  } else if(o.fuel&&o.fuel.length){
    I.state=null;
  } else {
    var rf=RT_FREQ[rt];
    if(isOpen===false) I.state=["Fermé","bad"]; else if(isOpen) I.state=["Ouvert","ok"]; else if(o.stat&&!/^[A-Z_]+$/.test(o.stat)) I.state=[o.stat,o.lv||""];
    if(occ!=null&&isOpen!==false) I.hero={n:occ,u:occ<=1?"personne sur place":"personnes sur place",cap:rf&&rf[2]?rf[0]:"",lv:rf?rf[1]:"",seg:rf?rf[2]:null};
    else if(rf&&rf[2]&&isOpen!==false) I.hero={txt:rf[0],lv:rf[1],seg:rf[2]};
  }
  if(I.sched&&isOpen==null&&!I.state) I.state=I.sched.open?["Ouvert","ok"]:["Fermé","bad"];
  var hide=/^(etat|état|occupation|places au total|statut|status|realtimestatus)$/i;
  I.rows=(o.kv||[]).filter(function(p){ var l=String(p[0]).trim(); if(hide.test(norm(l))) return false; if(/^[A-Z_]{3,}$/.test(String(p[1]))) return false; if(o.tel&&String(p[1]).trim()===String(o.tel).trim()) return false; if(I.hero&&s.m==="park"&&/occupation/i.test(l)) return false; return true; });
  if(s.m==="park"&&o.tot) I.rows.unshift(["Capacité",fmt(o.tot)+" places"]);
  return I;
}
function rcMeter(I){
  var h=I.hero; if(!h) return "";
  if(h.meter!=null) return '<div class="u-rcm"><i style="--p:'+(h.meter*100).toFixed(1)+'%" class="'+(h.lv||"")+'"></i></div>'+(h.ml?'<span class="u-rcml">'+esc(h.ml)+'</span>':'');
  if(h.seg) return '<div class="u-rcs '+(h.lv||"")+'">'+[1,2,3].map(function(k){ return '<i'+(k<=h.seg?' class="on"':'')+'></i>'; }).join("")+'</div>';
  return "";
}
/* ══════════ SIGNALEMENTS COMMUNAUTAIRES - style Uber, partagés à tous ══════════
   Réutilise la table publique existante « sg_reports » (déjà utilisée par la v117),
   via l'URL et la clé publique déjà présentes dans l'app : aucune modification
   de la base. Un nouveau type refusé par la base est renvoyé sous le type
   existant le plus proche. Visible 45 min, actualisé toutes les 30 s. */
var RP={MAX:45,seen:{},hid:{},layer:null,timer:null,busy:0,
  T:{police:{l:"Contrôle de police",s:"Police",c:"#1d4ed8"},radar_mobile:{l:"Radar mobile",s:"Radar mobile",c:"#6d28d9",fb:"police"},camera:{l:"Radar fixe",s:"Radar fixe",c:"#3f3f46"},
     accident:{l:"Accident",s:"Accident",c:"#dc2626"},works:{l:"Travaux",s:"Travaux",c:"#d97706",fb:"hazard"},hazard:{l:"Danger sur la route",s:"Danger",c:"#ea580c"},jam:{l:"Bouchon",s:"Bouchon",c:"#991b1b"}},
  O:["police","radar_mobile","camera","accident","works","hazard","jam"],
  I:{police:'<path d="M12 2.5l8 3v6c0 5-3.4 8.8-8 10.5-4.6-1.7-8-5.5-8-10.5v-6z"/><path d="M12 8l1.2 2.5 2.7.3-2 1.9.5 2.7L12 14.1 9.6 15.4l.5-2.7-2-1.9 2.7-.3z"/>',
     radar_mobile:'<path d="M3 17v-3.5l2-4.5h9l3 4.5h2.5a1.5 1.5 0 0 1 1.5 1.5V17z"/><circle cx="7" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/><path d="M8 5.5a5 5 0 0 1 7 0M9.8 7.3a2.5 2.5 0 0 1 3.4 0"/>',
     camera:'<rect x="3" y="7" width="13" height="9" rx="2"/><circle cx="9.5" cy="11.5" r="2.3"/><path d="M16 10l4-2v8l-4-2M9 16v5M6 21h6"/>',
     accident:'<path d="M12 3.5l9.5 16.5h-19z"/><path d="M12 10v4.5M12 17.4v.2"/>',
     works:'<path d="M9.5 3h5l4.5 17h-14z"/><path d="M7.7 9.5h8.6M6.4 14.5h11.2M3 20.5h18"/>',
     hazard:'<circle cx="12" cy="12" r="9"/><path d="M12 7v6M12 16.4v.2"/>',
     jam:'<path d="M3 17v-4l2-5h10l2 5v4M3 17h14M3 13h14"/><circle cx="6.5" cy="15" r=".7"/><circle cx="13.5" cy="15" r=".7"/><path d="M19 9h2.5M19 13h2.5"/>'}};
function rpSvg(k){ return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">'+(RP.I[k]||RP.I.hazard)+'</svg>'; }
function rpCfg(){ var u=(typeof SB_URL!=="undefined")?SB_URL:null, k=(typeof SB_KEY!=="undefined")?SB_KEY:null; return u&&k?{u:u,k:k}:null; }
function rpAgo(iso){ var m=Math.max(0,Math.round((Date.now()-new Date(iso).getTime())/60000)); return m<1?"à l'instant":"il y a "+m+" min"; }
function rpIcon(k,mine){ var t=RP.T[k]||RP.T.hazard; return L.divIcon({className:"u-rpm",iconSize:[40,48],iconAnchor:[20,46],html:'<div class="u-rpk'+(mine?" mine":"")+'" style="--c:'+t.c+'"><i>'+rpSvg(k)+'</i></div>'}); }
function rpAdd(r){
  if(!ui.map||!RP.layer) return; var k=RP.T[r.type]?r.type:"hazard", key=r.id!=null?"id"+r.id:(r.type+"|"+(+r.lat).toFixed(5)+"|"+(+r.lon).toFixed(5));
  if(RP.seen[key]||RP.hid[key]) return; var age=(Date.now()-new Date(r.created_at).getTime())/60000; if(age>RP.MAX) return;
  var t=RP.T[k], m=L.marker([+r.lat,+r.lon],{icon:rpIcon(k,r._mine),zIndexOffset:1500}).addTo(RP.layer); m._rpT=new Date(r.created_at).getTime(); RP.seen[key]=m;
  m.bindPopup(function(){ return '<div class="u-rpp"><div class="u-rpph"><i style="--c:'+t.c+'">'+rpSvg(k)+'</i><span><b>'+t.l+'</b><small>Signalé '+rpAgo(r.created_at)+' · visible par tous</small></span></div><div class="u-rppb"><button type="button" data-rpa="y">Toujours là</button><button type="button" data-rpa="n">N\'est plus là</button></div></div>'; },{className:"u-rppw",closeButton:false,offset:[0,-40],maxWidth:280});
  m.on("popupopen",function(e){ var el=e.popup.getElement(); if(!el) return; el.querySelectorAll("[data-rpa]").forEach(function(b){ b.onclick=function(){ if(b.getAttribute("data-rpa")==="y"){ rpPost(k,+r.lat,+r.lon,null,true); } else { RP.hid[key]=1; try{ RP.layer.removeLayer(m); }catch(_){} delete RP.seen[key]; toast("Masqué sur votre carte · merci"); } m.closePopup(); }; }); });
}
function rpLoad(){
  var c=rpCfg(); if(!c||!ui.map||!RP.layer||document.hidden) return;
  var since=new Date(Date.now()-RP.MAX*60000).toISOString();
  fetch(c.u+"/rest/v1/sg_reports?select=id,type,lat,lon,created_at&created_at=gte."+encodeURIComponent(since)+"&order=created_at.desc&limit=400",{headers:{"apikey":c.k,"Authorization":"Bearer "+c.k}})
    .then(function(r){ return r.ok?r.json():[]; }).then(function(a){ if(!Array.isArray(a)) return;
      for(var key in RP.seen){ var mm=RP.seen[key]; if(mm&&mm._rpT&&(Date.now()-mm._rpT)/60000>RP.MAX){ try{ RP.layer.removeLayer(mm); }catch(_){} delete RP.seen[key]; } }
      a.forEach(function(r){ if(r&&r.lat!=null&&r.lon!=null) rpAdd(r); }); }).catch(function(){});
}
function rpPost(k,lat,lon,acc,confirm){
  var c=rpCfg(), t=RP.T[k]; if(!c){ toast("Signalement indisponible pour le moment"); return; }
  var send=function(type){ return fetch(c.u+"/rest/v1/sg_reports",{method:"POST",headers:{"apikey":c.k,"Authorization":"Bearer "+c.k,"Content-Type":"application/json","Prefer":"return=minimal"},
    body:JSON.stringify({type:type,lat:lat,lon:lon,accuracy:acc||null,email:(function(){ try{ var u=JSON.parse(localStorage.getItem("sg_user")||"{}"); return u&&u.email||null; }catch(_){ return null; } })()})}); };
  if(!confirm) rpAdd({type:k,lat:lat,lon:lon,created_at:new Date().toISOString(),_mine:1});
  send(k).then(function(r){ if(r.ok) return r; if(t.fb) return send(t.fb); throw 0; }).then(function(r){ if(!r||!r.ok) throw 0; toast(confirm?"Merci, signalement confirmé":t.l+" signalé · visible par tous"); setTimeout(rpLoad,1500); })
    .catch(function(){ toast("Envoi impossible · vérifiez votre connexion"); });
}
function rpSend(k){
  haptic(); rpClose();
  var go=function(lat,lon,acc){ rpPost(k,lat,lon,acc,false); };
  if(POS&&isFinite(POS.lat)){ go(POS.lat,POS.lon,POS.acc); return; }
  try{ navigator.geolocation.getCurrentPosition(function(p){ go(p.coords.latitude,p.coords.longitude,p.coords.accuracy); },function(){ if(POS) go(POS.lat,POS.lon,POS.acc); else toast("Activez la localisation pour signaler à votre position"); },{enableHighAccuracy:true,timeout:8000,maximumAge:5000}); }
  catch(_){ if(POS) go(POS.lat,POS.lon,POS.acc); else toast("Position indisponible"); }
}
function rpOpen(){
  haptic(); var w=$("u-rp"); if(!w) return;
  w.innerHTML='<div class="u-rpc" role="dialog" aria-modal="true" aria-labelledby="u-rpt"><div class="u-grab"></div><div class="u-rph"><h5 id="u-rpt">Signaler</h5><p>À votre position, visible par tous les utilisateurs pendant 45 min.</p></div>'+
    '<div class="u-rpg">'+RP.O.map(function(k,i){ var t=RP.T[k]; return '<button type="button" class="u-rpb" style="--c:'+t.c+';--i:'+i+'" data-rp="'+k+'"><i>'+rpSvg(k)+'</i><b>'+t.s+'</b></button>'; }).join("")+'</div>'+
    '<button type="button" class="u-rpx" data-rpx="1">Annuler</button></div>';
  w.classList.add("on"); w.onclick=function(e){ var b=e.target.closest("[data-rp]"); if(b){ rpSend(b.getAttribute("data-rp")); return; } if(e.target===w||e.target.closest("[data-rpx]")) rpClose(); };
}
function rpClose(){ var w=$("u-rp"); if(w) w.classList.remove("on"); }
function rpInit(){
  if(!ui.map) return; RP.seen={}; RP.layer=L.layerGroup().addTo(ui.map);
  clearInterval(RP.timer); RP.timer=setInterval(function(){ if(ui.det&&ui.map) rpLoad(); else clearInterval(RP.timer); },30000);
  var mt=null; ui.map.on("moveend",function(){ clearTimeout(mt); mt=setTimeout(rpLoad,700); }); setTimeout(rpLoad,400);
}

/* ══════════ LECTURE « EN DIRECT » D'UN ENREGISTREMENT ══════════
   Traduit les champs bruts réels (realtimestatus, isopen, occupation, dayschedule,
   libre/total, averagewaitingtime…) en libellés clairs. Rien n'est inventé :
   un champ absent = rien d'affiché. */
function rtsLab(v,park){ v=String(v==null?"":v).trim().toUpperCase(); if(!v) return null;
  var P={GREEN:["Places disponibles","ok"],ORANGE:["Se remplit","warn"],RED:["Presque complet","bad"],BLACK:["Fermé","bad"],FULL:["Complet","bad"],CLOSED:["Fermé","bad"]};
  var G={GREEN:["Affluence faible","ok"],ORANGE:["Affluence modérée","warn"],RED:["Forte affluence","bad"],BLACK:["Fermé","bad"],CLOSED:["Fermé","bad"],OPEN:["Ouvert","ok"],FULL:["Complet","bad"]};
  return (park?P:G)[v]||null; }
function hhmm(h,m){ h=+h; m=+m||0; return h+" h"+(m?" "+(m<10?"0":"")+m:""); }
function schedOf(raw){ var a=raw; if(typeof a==="string"){ if(!/^\s*\[/.test(a)) return null; try{ a=JSON.parse(a); }catch(_){ return null; } }
  if(!Array.isArray(a)||!a.length) return null;
  var out=a.map(function(x){ if(!x||x.openingHour==null||x.closingHour==null) return null; return {o:(+x.openingHour)*60+(+x.openingMinute||0),c:(+x.closingHour)*60+(+x.closingMinute||0),t:hhmm(x.openingHour,x.openingMinute)+" – "+hhmm(x.closingHour,x.closingMinute),co:hhmm(x.closingHour,x.closingMinute),oo:hhmm(x.openingHour,x.openingMinute)}; }).filter(function(x){ return x&&isFinite(x.o)&&isFinite(x.c); });
  return out.length?out:null; }
function schedNow(sc){ if(!sc) return null; var d=new Date(), n=d.getHours()*60+d.getMinutes(), i;
  for(i=0;i<sc.length;i++){ if(n>=sc[i].o&&n<sc[i].c) return ["Ferme à "+sc[i].co,"ok",sc[i].c-n]; }
  for(i=0;i<sc.length;i++){ if(n<sc[i].o) return ["Ouvre à "+sc[i].oo,"warn",sc[i].o-n]; }
  return ["Fermé pour aujourd'hui","bad",0]; }
function liveInfo(o,s){
  var r=o.r||{}, park=s.m==="park"||o.ly==="occupation-parkings-temps-reel"||o.ly==="_pr", L={chips:[],hide:/^$/};
  var has=function(k){ return Object.prototype.hasOwnProperty.call(r,k)&&r[k]!==null&&r[k]!==""; };
  /* ouverture réelle */
  if(has("isopen")) L.open=(+r.isopen===1||r.isopen===true)?["Ouvert","ok"]:["Fermé","bad"];
  else if(has("etat_descriptif")) L.open=/ferm/i.test(r.etat_descriptif)?["Fermé","bad"]:(/ouvert/i.test(r.etat_descriptif)?["Ouvert","ok"]:[String(r.etat_descriptif),""]);
  /* niveau temps réel */
  var rt=has("realtimestatus")?rtsLab(r.realtimestatus,park):null;
  if(rt&&!(L.open&&L.open[1]==="bad"&&rt[0]==="Fermé")) L.lvl=rt;
  if(L.open&&L.open[1]==="bad") L.lvl=null;
  /* horaires du jour */
  var sc=has("dayschedule")?schedOf(r.dayschedule):null;
  if(sc){ L.hours=sc.map(function(x){ return x.t; }).join(" · "); L.next=schedNow(sc); }
  /* valeur principale */
  if(park&&o.val!=null){ L.hero={n:fmt(o.val),u:o.val<=1?"place libre":"places libres",sub:o.tot?"sur "+fmt(o.tot):""};
    if(o.tot){ var f=Math.max(0,Math.min(1,o.val/o.tot)); L.meter={p:f,l:Math.round((1-f)*100)+" % occupé",lv:o.lv}; } }
  else if(s.m==="wait"&&o.val!=null) L.hero={n:String(Math.round(o.val)),u:"min d'attente",sub:""};
  else if(has("occupation")&&isFinite(+r.occupation)&&!(L.open&&L.open[1]==="bad")){ var oc=+r.occupation; L.hero={n:fmt(oc),u:oc<=1?"personne sur place":"personnes sur place",sub:""}; }
  else if(o.fuel&&o.fuel.length){ var m=o.fuel.filter(function(f){ return f.k==="gazole"; })[0]||o.fuel[0]; L.hero={n:m.v.toFixed(3).replace(".",","),u:"€ / L · "+m.n,sub:""}; }
  else if((s.m==="gbfs"||/_gbfs$/.test(o.ly||""))&&o.val!=null) L.hero={n:String(o.val),u:o.val<=1?"vélo disponible":"vélos disponibles",sub:""};
  else if(s.m==="traffic"&&o.lbl) L.hero={n:o.lbl,u:"en ce moment",sub:"",txt:1};
  /* champs déjà traduits ci-dessus → masqués de la grille */
  L.hide=/^(etat|état|occupation|places au total|realtimestatus|real ?time ?status|isopen|is open|libre|total|dayschedule|day ?schedule|couleur occup|taux occup.*|temps d'attente|average ?waiting ?time)$/i;
  return L;
}
function liveDecor(o,s){
  if(o.ap||o.cad) return; var L=liveInfo(o,s);
  if(L.open&&s.m==="gen"){ o.stat=L.open[0]; o.closed=L.open[1]==="bad"; }
  if(s.m==="gen"&&o.r&&o.r.occupation!=null&&isFinite(+o.r.occupation)){
    if(o.closed){ o.lv="bad"; o.vh='<span style="font-size:11.5px;font-weight:800">Fermé</span>'; o.lbl="Fermé"; }
    else { o.val=+o.r.occupation; o.vh=fmt(o.val)+'<small>pers.</small>'; o.lbl=fmt(o.val)+" pers."; o.lv=L.lvl?L.lvl[1]:""; if(L.lvl) o.stat=L.lvl[0]; } }
  o.kv=o.kv.filter(function(p){ var l=norm(String(p[0])).trim(); if(L.hide.test(l)) return false; if(/^[A-Z_]{3,}$/.test(String(p[1]))&&rtsLab(p[1],0)) return false; return true; });
}
function selCard(o){
  var D=ui.det, s=D.s; if(!o) return ""; if(o.ap) return apCard(o);
  var title=o.gen&&o.street?o.street:o.t, sub=[addrLine(o)!==title?addrLine(o):"",o.km!=null?dtxt(o.km)+" de vous":""].filter(Boolean).join(" · ");
  if(o.stat&&s.m==="status") sub=o.stat+(sub?" · "+sub:"");
  var L=liveInfo(o,s), fv=isFavP(o), kv=o.kv.filter(function(p){ return !L.hide.test(norm(String(p[0])).trim()); });
  var chip=function(c,cl){ return '<span class="u-sxc '+(c[1]||"")+'">'+(cl?'<i></i>':'')+esc(c[0])+'</span>'; };
  var chips=[]; if(L.open) chips.push(chip(L.open,1)); if(L.lvl&&!L.hero) chips.push(chip(L.lvl)); if(L.next&&!(L.open&&L.open[1]==="bad"&&L.next[1]==="ok")) chips.push(chip(L.next)); if(s.m==="status"&&o.stat&&!L.open) chips.push(chip([o.stat,o.lv]));
  var hero=L.hero?'<div class="u-sxh"><div class="u-sxn"><b class="'+(L.hero.txt?"tx":"")+'" data-roll>'+esc(L.hero.n)+'</b><span>'+esc(L.hero.u)+(L.hero.sub?' <em>'+esc(L.hero.sub)+'</em>':'')+'</span></div>'+(L.lvl?chip(L.lvl,1):'')+'</div>':'';
  var meter=L.meter?'<div class="u-sxm '+(L.meter.lv||"")+'"><i style="--p:'+(1-L.meter.p).toFixed(3)+'"></i><span>'+esc(L.meter.l)+'</span></div>':'';
  var hours=L.hours?'<div class="u-sxo"><span>Horaires du jour</span><b>'+esc(L.hours)+'</b></div>':'';
  var cells=kv.map(function(p){ var v=String(p[1]), w=v.length>26||String(p[0]).length>22; return '<div'+(w?' class="w"':'')+'><u>'+esc(p[0])+'</u><em>'+esc(v)+'</em></div>'; }).join("");
  return '<div class="u-sel u-sx">'+(o.lyn?'<small class="u-lyn">'+o.le+' '+esc(o.lyn)+'</small>':'')+'<div class="u-selt">'+vBox(o,s)+'<div style="min-width:0;flex:1"><b>'+esc(title)+'</b>'+(sub?'<span>'+esc(sub)+'</span>':'')+'</div>'+
    (o.adr?'':'<button type="button" class="u-star u-cstar'+(fv?" on":"")+'" data-a="fav" aria-label="Favori">'+(fv?IC.starf:IC.star)+'</button>')+'</div>'+
    hero+meter+(chips.length?'<div class="u-sxs">'+chips.join("")+'</div>':'')+hours+
    (o.stop?'<div class="u-depw"><div class="u-deph">Prochains passages</div><div class="u-dep" id="u-dep"></div></div>':'')+
    (o.ref?'<span class="u-ref">'+(o.cad?"Réf. cadastrale ":"Réf. ")+esc(o.ref)+'</span>':'')+
    contactRow(o)+
    (cells?'<div class="u-sxk"><div class="u-sxkh">Informations</div><div class="u-kv u-sxkv">'+cells+'</div></div>':'')+
    (o.cam&&o.desc?'<p class="u-cdesc">'+esc(o.desc)+'</p>':'')+
    (o.cam?'<div class="u-sela"><button type="button" class="u-btn dark mtl mtl-r" data-a="cam">'+(camPrem()?'▶ Voir en direct':'🔒 Voir en direct · Premium')+'</button><button type="button" class="u-btn" data-a="go" aria-label="Y aller">'+IC.nav+'</button></div>':
    '<div class="u-sela"><button type="button" class="u-btn dark mtl mtl-r" data-a="go">'+IC.nav+' Y aller</button><button type="button" class="u-btn" data-a="more">Tout voir</button></div>')+
    (D.items.length>1?'<div class="u-sela u-pager"><button type="button" class="u-btn" data-a="prev" aria-label="Précédent">'+IC.prev+'</button><span class="u-nav">'+(D.sel+1)+' / '+D.items.length+'</span><button type="button" class="u-btn" data-a="next" aria-label="Suivant">'+IC.next+'</button></div>':'')+'</div>';
}
function cap(s){ s=String(s||""); return s.charAt(0).toUpperCase()+s.slice(1); }
function groupKey(o){ return o.cad?("Section "+(o.sec||"?")):(o.street?cap(o.street):(o.city?"Autour de "+o.city:"Adresse non précisée")); }
/* ══════════ CARTE DE LA VILLE : navigateur de services (feuille dépliée) ══════════
   Niveau 1 : tous les services, avec leur résumé réel en direct.
   Niveau 2 : tous les lieux du service choisi, avec leur valeur réelle (ex. 766 / 955 places).
   Toucher un lieu → fiche complète + la carte se cadre dessus. */
function itemSub(o){
  var sm=ui.det&&!o.ly?ui.det.s.m:"", park=o.ly==="occupation-parkings-temps-reel"||o.ly==="_pr"||sm==="park", gb=/_gbfs$/.test(o.ly||"")||sm==="gbfs", a=[];
  if(park&&o.val!=null) a.push(fmt(o.val)+(o.tot?" / "+fmt(o.tot):"")+" "+(o.val<=1?"place libre":"places libres"));
  else if(o.ap&&o.val!=null) a.push(o.val+" "+(o.val<=1?"véhicule disponible":"véhicules disponibles"));
  else if(gb&&o.val!=null) a.push(o.val+" "+(o.val<=1?"vélo disponible":"vélos disponibles"));
  else if(o.fuel&&o.fuel.length) a.push(o.stat);
  else if(o.r&&o.r.occupation!=null&&!o.closed&&isFinite(+o.r.occupation)) a.push(fmt(+o.r.occupation)+" pers. sur place");
  if(o.stat&&a.indexOf(o.stat)<0&&!(park&&/^ouvert$/i.test(o.stat))) a.push(o.stat);
  if(o.closed&&a.join(" ").indexOf("Fermé")<0) a.push("Fermé");
  var ad=addrLine(o); if(ad&&ad!==o.t) a.push(ad);
  return a.join(" · ");
}
function brIco(id,e){ var K=window.SGLineKey, f=window.SGIcon; return (K&&f&&K[id])?f(K[id]):icoHTML(id,e); }
function browseHTML(){
  var D=ui.det, ls=LAYERS.filter(function(l){ return l[0]!=="_live"; });
  if(!D.cat){
    return '<div class="u-br"><div class="u-brh"><b>Tous les services</b><span>Touchez un service pour voir tous ses lieux en direct</span></div>'+ls.map(function(l,i){
      var on=!!LAYON[l[0]], a=D.items.filter(function(o){ return o.ly===l[0]; }), sub=on?(a.length?layerSum(l[0],a):(LYERR[l[0]]?"Service momentanément indisponible":"Aucun lieu dans cette zone")):"Masqué sur la carte · touchez pour l'afficher";
      return '<button type="button" class="u-brr" style="--i:'+i+'" data-cat="'+l[0]+'"><i class="u-bri">'+brIco(l[0],l[1])+'</i><span class="u-brm"><b>'+esc(l[2])+'</b><small>'+esc(sub)+'</small></span>'+(on&&a.length?'<em class="u-brn">'+a.length+'</em>':'')+'<svg class="u-brc" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 6 15 12 9 18"/></svg></button>'; }).join("")+'</div>';
  }
  var L0=LAYERS.filter(function(l){ return l[0]===D.cat; })[0]||[D.cat,"•",D.cat], idx=[];
  D.items.forEach(function(o,i){ if(o.ly===D.cat) idx.push(i); });
  idx.sort(function(a,b){ var A=D.items[a], B=D.items[b], da=A.km!=null?A.km:(A.dc!=null?A.dc:1e9), db=B.km!=null?B.km:(B.dc!=null?B.dc:1e9); return da-db||String(A.t).localeCompare(String(B.t),"fr"); });
  var h='<div class="u-br"><div class="u-brt"><button type="button" class="u-brb" data-cat="" aria-label="Retour aux services"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 6 9 12 15 18"/></svg></button><i class="u-bri">'+brIco(L0[0],L0[1])+'</i><span class="u-brm"><b>'+esc(L0[2])+'</b><small>'+esc(idx.length?layerSum(D.cat,idx.map(function(i){ return D.items[i]; })):(D.loading?"Chargement en direct…":"Aucun lieu dans cette zone"))+'</small></span></div>';
  if(idx.length>6) h+='<div class="u-filter">'+IC.search+'<input id="u-flt" type="search" autocomplete="off" placeholder="Nom, rue…"/></div>';
  if(!idx.length) h+=D.loading?'<div class="u-skr"></div><div class="u-skr"></div><div class="u-skr"></div>':'<div class="u-err">Aucun lieu publié dans cette zone. Déplacez la carte puis touchez « Rechercher dans cette zone ».</div>';
  h+='<div class="u-grp" data-g="cat">'+idx.map(function(i,n){ var o=D.items[i], sub=itemSub(o), hs=norm([o.t,sub,o.city,o.ref].join(" "));
    return '<div class="u-it u-bri2'+(i===D.sel?" on":"")+'" style="--i:'+n+'" data-i="'+i+'" data-h="'+esc(hs)+'">'+vBox(o,D.s)+'<div class="u-itm"><b>'+esc(o.gen&&o.street?o.street:o.t)+'</b>'+(sub?'<span>'+esc(sub)+'</span>':'')+'</div>'+(o.km!=null?'<span class="u-itd">'+dtxt(o.km)+'</span>':(o.dc!=null?'<span class="u-itd">'+dtxt(o.dc)+'</span>':''))+'</div>'; }).join("")+'</div></div>';
  return h;
}
function catPick(id){
  var D=ui.det; if(!D) return; haptic(); D.cat=id||null; D.flt="";
  if(id&&!LAYON[id]){ LAYON[id]=1; D.loading=1; renderLayers(); fltBadge(); D.keys=null; D.ext.all=1; loadDet(false); setTimeout(function(){ if(ui.det===D){ D.loading=0; if(D.view==="list") renderSheet(); } },9000); }
  renderSheet(); var b=$("u-shb"); if(b) b.scrollTop=0;
}
function listHTML(){
  if(ui.det&&ui.det.s.m==="multi") return browseHTML();
  var D=ui.det, s=D.s, G={}, order=[];
  D.items.forEach(function(o,i){ var k=groupKey(o); if(!G[k]){ G[k]={k:k,it:[],city:o.city}; order.push(k); } G[k].it.push(i); });
  order.sort(function(a,b){ var na=/^(Adresse non|Autour de)/.test(a), nb=/^(Adresse non|Autour de)/.test(b); if(na!==nb) return na?1:-1;
    var sa=/^Section /.test(a)&&/^Section /.test(b); if(sa){ return String(a.slice(8)).localeCompare(String(b.slice(8)),"fr",{numeric:true}); } return a.localeCompare(b,"fr",{sensitivity:"base"}); });
  var h='<div class="u-filter">'+IC.search+'<input id="u-flt" type="search" autocomplete="off" placeholder="'+(s.m==="cad"?"Section, n° de parcelle, commune…":"Rue, référence, nom…")+'"/></div>', n=0;
  order.forEach(function(k){ var g=G[k];
    g.it.sort(function(a,b){ var A=D.items[a], B=D.items[b]; return String(A.cad?A.par:(A.num||"")).localeCompare(String(B.cad?B.par:(B.num||"")),"fr",{numeric:true})||String(A.ref).localeCompare(String(B.ref),"fr",{numeric:true})||String(A.t).localeCompare(String(B.t),"fr"); });
    h+='<div class="u-grp" data-g="'+esc(norm(k))+'"><div class="u-gh"><b>'+esc(k)+'</b><span>'+g.it.length+(g.city&&!/^Autour/.test(k)?" · "+esc(g.city):"")+'</span></div>'+g.it.map(function(i){ var o=D.items[i];
      var main=o.cad?("Parcelle "+o.par):(o.ref?"Réf. "+o.ref:(o.gen?((o.num?"N° "+o.num:"")||o.t):o.t));
      var sub=(!o.cad&&(o.ly==="occupation-parkings-temps-reel"||s.m==="park"||o.ap||/_gbfs$/.test(o.ly||"")||s.m==="gbfs"||(o.r&&o.r.occupation!=null)))?itemSub(o):o.cad?[o.area!=null?fmtArea(o.area):"",o.city].filter(Boolean).join(" · "):[o.ref&&!o.gen?o.t:"",o.num&&!(o.gen&&!o.ref)?"n° "+o.num:"",o.stat||""].filter(Boolean).join(" · ")||(o.kv[0]?o.kv[0][0]+" : "+o.kv[0][1]:"");
      var hs=norm([k,main,sub,o.t,o.ref,o.city].join(" "));
      return '<div class="u-it'+(i===D.sel?" on":"")+'" style="--i:'+(n++)+'" data-i="'+i+'" data-h="'+esc(hs)+'">'+vBox(o,s)+'<div class="u-itm"><b>'+esc(main)+'</b>'+(sub?'<span>'+esc(sub)+'</span>':'')+'</div>'+(o.km!=null?'<span class="u-itd">'+dtxt(o.km)+'</span>':'')+'</div>'; }).join("")+'</div>'; });
  if(!D.keys&&s.m!=="gbfs"&&s.m!=="cad"&&s.m!=="multi"&&D.total>D.offset) h+='<button type="button" class="u-more" data-a="load">Afficher plus ('+fmt(D.total-D.offset)+' restants)</button>';
  return h;
}
function filterList(){
  var D=ui.det, q=norm(D.flt||"").trim(), gs=document.querySelectorAll("#u-shb .u-grp");
  for(var i=0;i<gs.length;i++){ var its=gs[i].querySelectorAll(".u-it"), n=0; for(var j=0;j<its.length;j++){ var ok=!q||its[j].getAttribute("data-h").indexOf(q)>=0; its[j].style.display=ok?"":"none"; if(ok) n++; } gs[i].style.display=n?"":"none"; }
}
function loadMore(){
  var D=ui.det; if(!D) return; var s=D.s, b=document.querySelector('#u-shb [data-a="load"]'); if(b) b.textContent="Chargement…";
  records(s.id,{limit:100,offset:D.offset,near:D.center||refPoint()}).then(function(x){ if(ui.det!==D) return; var more=normItems(s,x,(ui.near&&POS)?POS:null); D.items=mergeItems(D.items,more,1000); D.offset+=(x.r.results||[]).length; drawMarkers(false); renderSheet(); enrich(D.items,function(){ if(ui.det===D) renderSheet(); }); }).catch(function(){ if(b) b.textContent="Réessayer"; });
}

/* contacts cliquables (appeler · e-mail · site · horaires · fiche officielle) */
function contactRow(o){
  var a=[];
  if(o.tel) a.push('<a class="u-ct" href="tel:'+esc(String(o.tel).replace(/\(0\)/,"").replace(/[^\d+]/g,""))+'">📞<span>Appeler</span></a>');
  if(o.mail) a.push('<a class="u-ct" href="mailto:'+esc(o.mail)+'">✉️<span>E-mail</span></a>');
  if(o.web) a.push('<a class="u-ct" href="'+esc(o.web)+'" target="_blank" rel="noopener">🌐<span>Site web</span></a>');
  if(o.hlink) a.push('<a class="u-ct" href="'+esc(o.hlink)+'" target="_blank" rel="noopener">🕒<span>Horaires</span></a>');
  if(o.fiche) a.push('<a class="u-ct" href="'+esc(o.fiche)+'" target="_blank" rel="noopener">ℹ️<span>Fiche officielle</span></a>');
  return a.length?'<div class="u-cts">'+a.join("")+'</div>':'';
}
/* ══════════ FICHE COMPLÈTE D'UN LIEU ══════════ */
var MODES={pieton:["🚶","À pied","foot"],velo:["🚲","Vélo","bike"],trott:["🛴","Trottinette","bike"],voiture:["🚗","Voiture","car"],bus:["🚶","À pied","foot"]};
function openItem(o){
  var D=ui.det; if(!D) return; ui.item=o; var s=D.s;
  var title=o.gen&&o.street?o.street:o.t, ad=addrLine(o);
  var pills=[];
  if(s.m==="wait"&&o.val!=null) pills.push([Math.round(o.val)+" min","Temps d'attente",o.lv]);
  if(o.stat&&s.m!=="park"&&s.m!=="status"&&!o.fuel&&o.ly!=="_pr"&&o.ly!=="occupation-parkings-temps-reel") pills.push([o.stat,"En ce moment",o.closed?"bad":(o.stat==="Ouvert"?"ok":"")]);
  if(o.fuel&&o.fuel.length) o.fuel.slice(0,4).forEach(function(f,k){ pills.push([f.v.toFixed(3).replace(".",",")+" €",f.n,k===0||f.k==="gazole"?o.lv:""]); });
  if(s.m==="park"||o.ly==="occupation-parkings-temps-reel"||o.ly==="_pr"){ if(o.val!=null) pills.push([fmt(o.val),"Places libres",o.lv]); if(o.tot) pills.push([fmt(o.tot),"Places au total",""]); if(o.stat) pills.push([o.stat,"État",o.closed?"bad":"ok"]); }
  if(o.ap){ if(o.val!=null) pills.push([String(o.val),"Disponibles",o.on?o.lv:"bad"]); if(o.out!=null) pills.push([String(o.out),"Absentes",""]); if(o.cap!=null) pills.push([String(o.cap),"Capacité",""]); }
  else if((s.m==="gbfs"||/_gbfs$/.test(o.ly||""))&&o.val!=null) pills.push([String(o.val),(s.id==="autopartage_gbfs"||o.ly==="autopartage_gbfs")?"Véhicules":"Vélos dispo",o.lv]);
  if(s.m==="status"&&o.stat) pills.push([o.stat,"État",o.lv]);
  if(o.cad&&o.area!=null) pills.push([fmtArea(o.area).replace(/ \(.*\)/,""),"Surface",""]);
  try{ var LI=liveInfo(o,s); if(LI.hero&&s.m!=="park"&&s.m!=="wait"&&!o.fuel&&!o.ap&&!(s.m==="gbfs"||/_gbfs$/.test(o.ly||""))) pills.unshift([LI.hero.n,LI.hero.u.charAt(0).toUpperCase()+LI.hero.u.slice(1),LI.lvl?LI.lvl[1]:""]);
    if(LI.lvl&&s.m!=="park"&&o.stat!==LI.lvl[0]) pills.push([LI.lvl[0],"Niveau actuel",LI.lvl[1]]);
    if(LI.next) pills.push([LI.next[0],"Aujourd'hui",LI.next[1]]);
    if(LI.hours) o._hours=LI.hours; }catch(_){}
  if(o.km!=null) pills.push([dtxt(o.km),"De vous",""]);
  var rows=[];
  if(ad) rows.push(["📍","Adresse",esc(ad)]);
  if(o._hours) rows.push(["🕒","Horaires du jour",esc(o._hours)]);
  if(o.ref) rows.push(["#",o.cad?"Référence cadastrale":"Référence",esc(o.ref)]);
  o.kv.forEach(function(p){ if(p[0]==="État"&&o.stat) return; rows.push(["•",p[0],esc(p[1])]); });
  if(o.g) rows.push(["🧭","Coordonnées GPS",o.g.lat.toFixed(6)+", "+o.g.lon.toFixed(6)]);
  var acts=[];
  if(o.cam) acts.push(['cam','▶',camPrem()?"En direct":"Premium","call"]);
  if(o.tel) acts.push(['tel:'+o.tel.replace(/[\s.-]/g,""),IC.phone,"Appeler","call"]);
  if(o.mail) acts.push(['mailto:'+o.mail,'✉️',"E-mail"]);
  if(o.web) acts.push([o.web,'🌐',"Site web"]); else if(o.url&&!o.fiche) acts.push([o.url,'🔗',o.ap?"Réserver":"Site"]);
  if(o.hlink) acts.push([o.hlink,'🕒',"Horaires"]);
  if(o.fiche) acts.push([o.fiche,'ℹ️',"Fiche officielle"]);
  if(ad||o.ref) acts.push(['copy',IC.copy,"Copier"]);
  acts.push(['share',IC.share,"Partager"]);
  var md=appMode(), mk=MODES[md]?MODES[md][2]:"foot";
  setIco($("u-iemo"),o.cad?"parcelles_cadastrales":(o.ly&&ICOK[o.ly]?o.ly:s.id),o.cad?"📐":(o.le||s.e));
  $("u-ibody").innerHTML='<h1>'+esc(title)+'</h1><div class="u-isub">'+esc(o.lyn||s.t)+(ad&&ad!==title?" · "+esc(ad):"")+'</div>'+
    (pills.length?'<div class="u-ipills">'+pills.map(function(p){ return '<div class="u-ipill '+(p[2]||"")+'"><b>'+esc(p[0])+'</b>'+esc(p[1])+'</div>'; }).join("")+'</div>':'')+
    (acts.length?'<div class="u-iacts">':'')+acts.map(function(a){ var lk=/^(tel:|mailto:|https?:)/.test(a[0]); return (lk?'<a class="u-iact'+(a[3]?' '+a[3]:'')+'" href="'+esc(a[0])+'"'+(/^https?:/.test(a[0])?' target="_blank" rel="noopener"':'')+'>':'<button type="button" class="u-iact" data-ia="'+a[0]+'">')+'<i>'+a[1]+'</i><span>'+a[2]+'</span>'+(lk?'</a>':'</button>'); }).join("")+(acts.length?'</div>':'')+
    (o.g?'<div class="u-ih">Itinéraire depuis votre position</div><div class="u-route" id="u-route"><div class="u-rmodes">'+[["foot","🚶","À pied"],["bike","🚲","Vélo"],["car","🚗","Voiture"]].map(function(m){ return '<button type="button" data-rm="'+m[0]+'" class="'+(m[0]===mk?"on":"")+'"><i>'+m[1]+'</i><b>'+m[2]+'</b><span data-rt="'+m[0]+'">—</span></button>'; }).join("")+'</div><div class="u-rinfo" id="u-rinfo"></div></div>':'')+
    (o.stop?'<div class="u-ih">Prochains passages</div><div class="u-dep" id="u-idep"></div>':'')+
    (o.ap?apExplain(o):'')+'<div class="u-ih">Informations</div>'+rows.map(function(r){ return '<div class="u-irow"><i>'+r[0]+'</i><div><u>'+esc(r[1])+'</u><em>'+r[2]+'</em></div></div>'; }).join("")+
    '';
  $("u-ibody").onclick=function(e){ var b=e.target.closest("[data-ia]"); if(b){ var k=b.getAttribute("data-ia"); if(k==="cam"){ openCam(o); return; } if(k==="go") navTo(o); else if(k==="share") share(o); else if(k==="copy") copyTxt([title,ad,o.ref?(o.cad?"Réf. cadastrale ":"Réf. ")+o.ref:""].filter(Boolean).join("\n")); return; }
    var r=e.target.closest("[data-rm]"); if(r){ routeTo(o,r.getAttribute("data-rm")); } };
  $("u-iscroll").scrollTop=0; $("u-item").classList.add("on"); starUI(); if(o.stop) fillDep(o,$("u-idep"));
  setTimeout(function(){ heroMap(o); if(o.g){ routeTo(o,mk,true); ["foot","bike","car"].forEach(function(m){ if(m!==mk) routeTo(o,m,true,true); }); } },40);
}
function copyTxt(t){ try{ navigator.clipboard.writeText(t).then(function(){ toast("Copié"); },function(){ toast("Copie impossible"); }); }catch(_){ toast("Copie impossible"); } }
function closeItem(silent){ if(!ui.item) return; ui.item=null; ui.rt=null; $("u-item").classList.remove("on"); setTimeout(function(){ if(!ui.item&&ui.imap){ try{ ui.imap.remove(); }catch(_){} ui.imap=null; } },260); }
function heroMap(o){
  if(typeof L==="undefined") return; if(ui.imap){ try{ ui.imap.remove(); }catch(_){} }
  ui.imap=L.map($("u-imap"),{zoomControl:false,attributionControl:false,dragging:false,touchZoom:false,scrollWheelZoom:false,doubleClickZoom:false,boxZoom:false,keyboard:false,tap:false,maxZoom:20});
  tiles(ui.imap); ui.ilay=L.layerGroup().addTo(ui.imap);
  if(o.shape&&(o.line||o.cad)){ var hc=o.cad?"#C8102E":itemCol(o,ui.det); if(!o.cad) L.geoJSON(o.shape,{style:{color:"#ffffff",weight:12,opacity:.95},interactive:false}).addTo(ui.imap); var gj=L.geoJSON(o.shape,{style:{color:hc,weight:o.cad?3:7,fillColor:hc,fillOpacity:.18}}).addTo(ui.imap); try{ ui.imap.fitBounds(gj.getBounds(),{padding:[40,40],maxZoom:19}); }catch(_){} }
  else if(o.g){ ui.imap.setView([o.g.lat,o.g.lon],17); L.marker([o.g.lat,o.g.lon],{icon:pinIcon(o.lv?COL2[o.lv]:"#0B0B0C",o.lbl,true,0,true,o.le||null)}).addTo(ui.imap); }
  setTimeout(function(){ try{ ui.imap.invalidateSize(); }catch(_){} },260);
}
/* itinéraire réel (tracé + durée) : piéton et vélo par les serveurs OSRM publics dédiés, voiture par le même serveur que l'app */
var RT={};
function routeTo(o,mode,auto,quiet){
  var box=$("u-rinfo"); if(!box||!o.g) return;
  if(!quiet){ var bs=document.querySelectorAll("#u-route [data-rm]"); for(var i=0;i<bs.length;i++) bs[i].classList.toggle("on",bs[i].getAttribute("data-rm")===mode); }
  var go=function(p){
    if(!p){ if(quiet) return; box.innerHTML='<span class="u-rnote">Activez votre position pour calculer le trajet.</span><button type="button" class="u-btn" id="u-rgps" style="margin-top:8px">Activer ma position</button>'; var gb=$("u-rgps"); if(gb) gb.onclick=function(){ locate(true).then(function(q){ if(q){ POS=q; routeTo(o,mode); } else toast("Position indisponible"); }); }; return; }
    var a=p.lon.toFixed(6)+","+p.lat.toFixed(6)+";"+o.g.lon.toFixed(6)+","+o.g.lat.toFixed(6);
    var u=mode==="car"?"https://router.project-osrm.org/route/v1/driving/"+a:"https://routing.openstreetmap.de/routed-"+mode+"/route/v1/driving/"+a;
    if(!quiet) box.innerHTML='<div class="u-skr" style="height:20px;margin:0"></div>';
    var key=mode+"|"+a, pr=RT[key]?Promise.resolve(RT[key]):getJSON(u+"?overview=full&geometries=geojson",12000).then(function(r){ if(!r||r.code!=="Ok"||!r.routes||!r.routes.length) throw new Error("x"); RT[key]=r.routes[0]; return r.routes[0]; });
    if(!quiet) ui.rt=key;
    pr.then(function(rt){ if(ui.item!==o) return;
      var min=Math.max(1,Math.round(rt.duration/60)), km=rt.distance/1000;
      var sp=document.querySelector('#u-route [data-rt="'+mode+'"]'); if(sp) sp.textContent=min>=60?Math.floor(min/60)+" h "+("0"+min%60).slice(-2):min+" min";
      if(quiet||ui.rt!==key) return;
      var arr=new Date(Date.now()+rt.duration*1000);
      box.innerHTML='<b>'+(min>=60?Math.floor(min/60)+" h "+("0"+min%60).slice(-2):min+" min")+'</b><span>'+dtxt(km)+' · arrivée vers '+("0"+arr.getHours()).slice(-2)+":"+("0"+arr.getMinutes()).slice(-2)+'</span>';
      if(ui.imap&&ui.ilay){ ui.ilay.clearLayers(); var ln=L.geoJSON(rt.geometry,{style:{color:"#0B0B0C",weight:5,opacity:.9,lineCap:"round"}}).addTo(ui.ilay);
        L.marker([p.lat,p.lon],{icon:L.divIcon({className:"u-dv",iconSize:[18,18],iconAnchor:[9,9],html:'<div class="u-me"></div>'}),interactive:false}).addTo(ui.ilay);
        try{ ui.imap.fitBounds(ln.getBounds(),{padding:[36,36],maxZoom:17}); }catch(_){} }
    }).catch(function(){ if(quiet){ var sp2=document.querySelector('#u-route [data-rt="'+mode+'"]'); if(sp2) sp2.textContent="—"; return; } if(ui.item!==o||ui.rt!==key) return; box.innerHTML='<span class="u-rnote">Trajet momentanément indisponible · '+dtxt(distKm(p,o.g))+' à vol d\'oiseau</span>'; });
  };
  var p0=POS||appPos(); if(p0) go(p0); else if(auto) go(null); else locate(true).then(go);
}
/* ── ouvrir dans une application de cartes ── */
function mapLinks(o){
  var la=o.g.lat.toFixed(6), lo=o.g.lon.toFixed(6), nm=encodeURIComponent((o.gen&&o.street?o.street:o.t)||"Destination"), md=appMode(), tm=md==="voiture"?"driving":(md==="velo"||md==="trott")?"bicycling":md==="bus"?"transit":"walking";
  return [["🗺️","Google Maps","https://www.google.com/maps/dir/?api=1&destination="+la+","+lo+"&travelmode="+tm],
          ["🚗","Waze","https://waze.com/ul?ll="+la+","+lo+"&navigate=yes"],
          ["🍎","Plans (Apple)","https://maps.apple.com/?daddr="+la+","+lo+"&q="+nm+"&dirflg="+(tm==="driving"?"d":tm==="transit"?"r":tm==="bicycling"?"b":"w")]];
}
/* « Y aller » : le GPS de Strass Go (aperçu du trajet, choix du mode, puis guidage vocal) - plus d'envoi vers une app externe */
function navTo(o){
  if(!o||!o.g){ toast("Position non disponible pour ce lieu"); return; }
  var d={lat:+o.g.lat,lon:+o.g.lon,label:(o.gen&&o.street?o.street:o.t)||"Destination"};
  haptic(); classicGo("map");
  var n=0, iv=setInterval(function(){ n++;
    var ok=window.SGNAV&&window.SGNAV.goTo&&typeof St!=="undefined"&&St&&St.map, vm=document.getElementById("view-map"), vis=vm&&vm.offsetParent!==null;
    if(ok&&(vis||n>6)){ clearInterval(iv); setTimeout(function(){ try{ St.map.invalidateSize(); }catch(_){} try{ window.SGNAV.goTo(d); }catch(e){ toast("Itinéraire indisponible pour le moment"); } },220); }
    else if(n>50){ clearInterval(iv); toast("Itinéraire indisponible pour le moment"); } },120);
}
function mapsSheet(o){
  if(!o||!o.g){ toast("Position non disponible pour ce lieu"); return; }
  var isA=/android/i.test(navigator.userAgent), la=o.g.lat.toFixed(6), lo=o.g.lon.toFixed(6), nm=(o.gen&&o.street?o.street:o.t)||"Destination";
  var links=mapLinks(o); if(isA) links.unshift(["📍","Application de cartes du téléphone","geo:"+la+","+lo+"?q="+la+","+lo+"("+encodeURIComponent(nm)+")"]);
  $("u-as").innerHTML='<div class="u-grab"></div><h5>Ouvrir dans…</h5><p>'+esc(nm)+'</p>'+links.map(function(l){ return '<a class="u-aso" href="'+esc(l[2])+'" target="_blank" rel="noopener"><i>'+l[0]+'</i>'+esc(l[1])+'</a>'; }).join("")+'<button type="button" class="u-asx">Annuler</button>';
  $("u-as").onclick=null; ui.as=true; $("u-asc").classList.remove("flt"); $("u-asc").classList.add("on"); haptic();
}
function closeAs(){ if(!ui.as) return; ui.as=false; $("u-asc").classList.remove("on"); setTimeout(function(){ if(!ui.as) $("u-asc").classList.remove("flt"); },260); }
function share(o){
  if(!o.g) return; var url="https://www.google.com/maps/search/?api=1&query="+o.g.lat.toFixed(6)+","+o.g.lon.toFixed(6), t=(o.gen&&o.street?o.street:o.t)||"";
  if(navigator.share){ navigator.share({title:t,text:t+(addrLine(o)?" - "+addrLine(o):""),url:url}).catch(function(){}); }
  else if(navigator.clipboard){ navigator.clipboard.writeText(url).then(function(){ toast("Lien copié"); },function(){}); }
}

/* ══════════ FICHES MÉTÉO, AIR & TRAFIC ══════════ */
function windDir(deg){ var d=["N","NNE","NE","ENE","E","ESE","SE","SSE","S","SSO","SO","OSO","O","ONO","NO","NNO"]; return d[Math.round(((deg||0)%360)/22.5)%16]; }
function uvCat(v){ v=v||0; if(v<3) return ["Faible","ok"]; if(v<6) return ["Modéré","warn"]; if(v<8) return ["Élevé","warn"]; if(v<11) return ["Très élevé","bad"]; return ["Extrême","bad"]; }
function hm(iso){ var d=new Date(iso); return isNaN(d)?"—":("0"+d.getHours()).slice(-2)+":"+("0"+d.getMinutes()).slice(-2); }
function cell(ic,k,v,cls){ return '<div class="w-c'+(cls?" "+cls:"")+'"><u>'+ic+' '+k+'</u><b>'+v+'</b></div>'; }
function aqHTML(a,compact,loc){
  var c=a.current||{}, v=Math.round(c.european_aqi||0), k=aqiCat(v), pct=Math.min(100,v);
  var adv=v<=20?"Air excellent : profitez-en dehors sans réserve.":v<=40?"Bonne qualité : conditions idéales pour bouger.":v<=60?"Qualité moyenne : vigilance pour les personnes sensibles.":v<=80?"Air dégradé : limitez les efforts intenses prolongés dehors.":v<=100?"Mauvais : personnes sensibles, réduisez les sorties.":"Très mauvais : évitez les efforts en extérieur.";
  var h=(loc?'<div class="w-aqw"><div class="w-loc">'+IC.pin+' Strasbourg · en ce moment</div>':'')+'<div class="w-aq'+(compact?" cp":"")+'"'+(compact?' data-go="_air" role="button" tabindex="0"':'')+'><div class="w-aqg" style="--p:'+pct+';--c:'+k[1]+'"><b>'+v+'</b><span>indice</span></div><div class="w-aqt"><small>Qualité de l\'air</small><b style="color:'+k[1]+'">'+k[0]+' '+k[2]+'</b><span>'+adv+'</span></div>'+(compact?CHEV:'')+'</div>';
  if(compact) return h;
  if(loc) h+='</div>';
  var pol=function(n,val,max){ val=val||0; var p=Math.min(100,Math.round(val/max*100)), col=p<40?"#0F9D58":p<70?"#D97706":"#C8102E"; return '<div class="w-pol"><div><b>'+n+'</b><span>'+fmt(Math.round(val*10)/10)+' µg/m³</span></div><i><s style="width:'+p+'%;background:'+col+'"></s></i></div>'; };
  h+='<div class="sgu-sec">Polluants</div><div class="w-pols">'+pol("Particules fines PM2.5",c.pm2_5,50)+pol("Particules PM10",c.pm10,80)+pol("Dioxyde d'azote NO₂",c.nitrogen_dioxide,100)+pol("Ozone O₃",c.ozone,180)+pol("Dioxyde de soufre SO₂",c.sulphur_dioxide,100)+pol("Monoxyde de carbone CO",c.carbon_monoxide,4000)+'</div>';
  var PL=[["alder_pollen","Aulne"],["birch_pollen","Bouleau"],["grass_pollen","Graminées"],["mugwort_pollen","Armoise"],["ragweed_pollen","Ambroisie"]].filter(function(x){ return c[x[0]]>0; });
  h+='<div class="sgu-sec">Pollens</div>'+(PL.length?'<div class="w-pols">'+PL.map(function(x){ var val=c[x[0]], p=Math.min(100,Math.round(val/80*100)); return '<div class="w-pol"><div><b>'+x[1]+'</b><span>'+fmt(Math.round(val*10)/10)+' grains/m³</span></div><i><s style="width:'+p+'%;background:'+(p<30?"#0F9D58":p<60?"#D97706":"#C8102E")+'"></s></i></div>'; }).join("")+'</div>':'<div class="w-note">Aucun pollen mesuré en ce moment.</div>');
  return h;
}
function detMeteo(){
  return Promise.all([meteo(),airq().catch(function(){ return null; })]).then(function(r){
    var w=r[0], a=r[1], c=w.current||{}, k=wmo(c.weather_code), h=w.hourly||{}, d=w.daily||{}, ic=(c.is_day===0&&c.weather_code<=1)?"🌙":k[0];
    var hs="", now=Date.now(), n=0, rain=null;
    for(var i=0;i<(h.time||[]).length&&n<24;i++){ var t=Date.parse(h.time[i]); if(t<now-3600000) continue; var pp=h.precipitation_probability?h.precipitation_probability[i]:null;
      if(rain==null&&n>0&&pp>=60) rain=new Date(t).getHours();
      hs+='<div class="w-h'+(n===0?" now":"")+'"><small>'+(n===0?"Maint.":new Date(t).getHours()+" h")+'</small><i>'+wmo(h.weather_code[i])[0]+'</i><b>'+Math.round(h.temperature_2m[i])+'°</b>'+(pp!=null?'<span class="'+(pp>=50?"wet":"")+'">'+(pp>0?pp+" %":"")+'</span>':'')+'</div>'; n++; }
    var wk="", J=["Dim.","Lun.","Mar.","Mer.","Jeu.","Ven.","Sam."], mn=Infinity, mx=-Infinity;
    (d.time||[]).forEach(function(_,i){ mn=Math.min(mn,d.temperature_2m_min[i]); mx=Math.max(mx,d.temperature_2m_max[i]); });
    var sp=Math.max(1,mx-mn);
    (d.time||[]).forEach(function(day,i){ var lo=d.temperature_2m_min[i], hi=d.temperature_2m_max[i], pp=d.precipitation_probability_max?d.precipitation_probability_max[i]:0, dt=new Date(day+"T12:00:00");
      wk+='<div class="w-d"><b>'+(i===0?"Aujourd'hui":J[dt.getDay()]+" "+dt.getDate())+'</b><i>'+wmo(d.weather_code[i])[0]+'</i><span class="w-pp">'+(pp>=20?"💧 "+pp+" %":"")+'</span><em>'+Math.round(lo)+'°</em><s><u style="left:'+((lo-mn)/sp*100).toFixed(1)+'%;right:'+((mx-hi)/sp*100).toFixed(1)+'%"></u></s><em class="hi">'+Math.round(hi)+'°</em></div>'; });
    var uv=Math.round(c.uv_index!=null?c.uv_index:0), uvm=Math.round(d.uv_index_max?d.uv_index_max[0]:0), uc=uvCat(uvm);
    var sr=d.sunrise?d.sunrise[0]:null, ss=d.sunset?d.sunset[0]:null, dl=sr&&ss?Math.round((Date.parse(ss)-Date.parse(sr))/60000):null;
    var hi0=d.temperature_2m_max?Math.round(d.temperature_2m_max[0]):null, lo0=d.temperature_2m_min?Math.round(d.temperature_2m_min[0]):null;
    $("sgu-dl").innerHTML='<div class="w-hero"><div class="w-loc">'+IC.pin+' Strasbourg · en ce moment</div><div class="w-main"><span class="w-ic">'+ic+'</span><b>'+Math.round(c.temperature_2m)+'°</b></div><div class="w-desc">'+esc(k[1])+'</div><div class="w-sub">Ressenti '+Math.round(c.apparent_temperature)+'°'+(hi0!=null?' · max '+hi0+'° · min '+lo0+'°':'')+'</div>'+
      (rain!=null&&!(c.precipitation>0)?'<div class="w-alert">☔ Pluie probable vers '+rain+' h</div>':(c.precipitation>0?'<div class="w-alert">🌧️ Il pleut en ce moment · '+fmt(c.precipitation)+' mm</div>':''))+'</div>'+
      '<div class="sgu-sec">Heure par heure</div><div class="w-hours">'+hs+'</div>'+
      (a?aqHTML(a,true):'')+
      '<div class="w-grid">'+cell("🌡️","Ressenti",Math.round(c.apparent_temperature)+"°")+cell("💨","Vent",Math.round(c.wind_speed_10m)+' <small>km/h '+windDir(c.wind_direction_10m)+'</small>')+
        cell("🌬️","Rafales",Math.round(c.wind_gusts_10m||0)+' <small>km/h</small>')+cell("💧","Humidité",Math.round(c.relative_humidity_2m)+' <small>%</small>')+
        cell("🔆","Indice UV",uvm+' <small class="'+uc[1]+'">'+uc[0]+'</small>')+cell("☁️","Nuages",Math.round(c.cloud_cover||0)+' <small>%</small>')+
        cell("🔵","Pression",Math.round(c.surface_pressure||0)+' <small>hPa</small>')+cell("🌧️","Pluie du jour",fmt(d.precipitation_sum?(Math.round(d.precipitation_sum[0]*10)/10):0)+' <small>mm</small>')+'</div>'+
      '<div class="sgu-sec">7 prochains jours</div><div class="w-week">'+wk+'</div>'+
      '<div class="w-grid">'+cell("🌅","Lever du soleil",hm(sr))+cell("🌇","Coucher du soleil",hm(ss))+(dl!=null?cell("☀️","Durée du jour",Math.floor(dl/60)+" h "+("0"+dl%60).slice(-2)):"")+(uv!=null?cell("🕶️","UV maintenant",String(uv)):"")+'</div>';
    var aq=document.querySelector("#sgu-dl .w-aq.cp"); if(aq) aq.onclick=function(){ closeDet(); openDet("_air"); };
    setMeta([]);
  });
}
function detAir(){ return airq().then(function(a){ $("sgu-dl").innerHTML=aqHTML(a,false,true); setMeta([]); }); }
/* v17 · info trafic façon notifications iOS : carte givrée, icône, titre, texte replié (« Afficher plus »), lignes en couleur officielle */
function ctsKind(m){ var s=norm(m.t+" "+m.d);
  if(/manifestation|cortege|rassemblement|marche/.test(s)) return ["Manifestation","📢","#7c3aed"];
  if(/travaux|chantier/.test(s)) return ["Travaux","🚧","#d97706"];
  if(/accident|incident|panne|malaise|intervention/.test(s)) return ["Incident","⚠️","#dc2626"];
  if(/neige|verglas|meteo|intemperie/.test(s)) return ["Météo","❄️","#0284c7"];
  if(/evenement|match|concert|marche de noel|course|fete/.test(s)) return ["Événement","🎟️","#0d9488"];
  if(/non desservi|deviation|devie|deplace|interrompu|terminus/.test(s)) return ["Déviation","↪️","#ea580c"];
  return ["Info trafic","ℹ️","#2563eb"]; }
function detCts(){
  return ctsMessages().then(function(a){
    var dl=$("sgu-dl");
    if(!a.length){ dl.innerHTML='<div class="u-big ok"><span class="e">✅</span><div><b style="font-size:24px">Aucune perturbation</b><span>Le réseau bus et tram circule normalement</span></div></div>'; setMeta([]); return; }
    var lines={}; a.forEach(function(m){ m.lines.forEach(function(l){ lines[lineLbl(l)]=1; }); });
    dl.innerHTML='<div class="nf-sum"><b>'+a.length+'</b><div><strong>information'+(a.length>1?'s':'')+' trafic en cours</strong><span>'+Object.keys(lines).length+' ligne'+(Object.keys(lines).length>1?'s':'')+' concernée'+(Object.keys(lines).length>1?'s':'')+' · source CTS en direct</span></div></div>'+
      '<div class="nf-list">'+a.map(function(m,i){ var k=ctsKind(m), long=(m.d||"").length>170;
        return '<article class="nf" style="--i:'+i+';--k:'+k[2]+'">'+
          '<header><span class="nf-app"><i>'+k[1]+'</i></span><span class="nf-src">'+esc(k[0])+' · CTS</span></header>'+
          '<b class="nf-t">'+esc(m.t)+'</b>'+
          (m.d?'<p class="nf-d'+(long?' clamp':'')+'">'+esc(m.d)+'</p>'+(long?'<button type="button" class="nf-more" onclick="var p=this.previousElementSibling;p.classList.toggle(\'clamp\');this.textContent=p.classList.contains(\'clamp\')?\'Afficher plus\':\'Afficher moins\'">Afficher plus</button>':''):'')+
          (m.lines.length?'<div class="nf-lines">'+m.lines.map(function(l){ var l2=lineLbl(l), tr=/^[A-F]$/i.test(l2); var c=lineCol(l2,tr?"tram":"bus"); if(c==="#75474c") c="#1f2937"; return '<em style="--lc:'+c+'">'+(tr?"Tram ":"")+esc(l2)+'</em>'; }).join("")+'</div>':'')+
        '</article>'; }).join("")+'</div>';
    setMeta([]);
  });
}

/* ── branchements ── */

/* ═════════════════════════════════════════════════════════════════════════
   v3 · NOUVEAU MENU PRINCIPAL - accueil façon Uber (vert → rouge Strasbourg)
   · s'ouvre tout seul après la connexion ; l'onglet « Accueil » de l'app y ramène
   · carte « en direct » : la ville en 3D (imagerie satellite + vrais tracés + trams en direct)
   · onglets Services · Dashboard (jauges en direct) · Favoris
   · barre du bas : compte · Rechercher · carte
   Aucune donnée inventée : tout vient des flux déjà utilisés (CTS via l'Api de l'app, open data, Open-Meteo).
   ═════════════════════════════════════════════════════════════════════════ */
var MAIN={on:false,classic:false,watch:false,lt:null};
var THREE_URL="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js";
function withThree(cb){
  if(window.THREE){ try{ cb(window.THREE); }catch(_){} return; }
  (withThree.q=withThree.q||[]).push(cb); if(withThree.l) return; withThree.l=1;
  var sc=document.createElement("script"); sc.src=THREE_URL; sc.async=true;
  sc.onload=function(){ var q=withThree.q||[]; withThree.q=[]; q.forEach(function(f){ try{ f(window.THREE); }catch(_){} }); };
  sc.onerror=function(){ withThree.l=0; withThree.q=[]; };
  document.head.appendChild(sc);
}

/* ── branchements de la nouvelle interface ── */
function v3Bind(){
  var r=$("sgu"); if(!r||r.getAttribute("data-v3")) return; r.setAttribute("data-v3","1");
  $("h-tabs").onclick=function(e){ var b=e.target.closest("[data-ht]"); if(!b) return; haptic(); setHomeTab(b.getAttribute("data-ht")); };
  $("h-lact").onclick=function(e){ var b=e.target.closest("[data-la]"); if(!b) return; haptic(); var a=b.getAttribute("data-la");
    if(a==="map") openDet("_carte",{direct:true}); else if(a==="stops") openLayerSolo("_stops"); else if(a==="wx") openDet("_meteo"); else if(a==="dash"){ setHomeTab("dash"); scrollToTabs(); } };
  $("h-lmap").onclick=function(){ haptic(); openDet("_carte",{direct:true}); };
  $("h-lmap").onkeydown=function(e){ if(e.key==="Enter"||e.key===" "){ e.preventDefault(); openDet("_carte",{direct:true}); } };
  $("h-lseg").onclick=function(e){ haptic(); var b=e.target&&e.target.closest?e.target.closest(".h-sg"):null, md=(b&&b.getAttribute("data-ln")==="BUS")?"bus":"tram"; openDet("_carte",{direct:true}); setTimeout(function(){ try{ if(ui.det) fitVeh(md); }catch(_){} },900); };
  $("h-lbdg").onclick=function(e){ var b=e.target.closest("[data-go]"); if(!b) return; haptic(); openDet(b.getAttribute("data-go")); };
  $("u-bb").onclick=function(e){ var b=e.target.closest("[data-bb]"); if(!b) return; haptic(); var a=b.getAttribute("data-bb");
    if(a==="set") openSettings(); else if(a==="map") openDet("_carte",{direct:true}); else enterSearch(); };
  $("h-qx").onclick=function(){ exitSearch(); };
  $("h-q").addEventListener("focus",function(){ if(!$("sgu").classList.contains("srch")) enterSearch(true); });
  $("d-root").onclick=dashClicks;
  $("f-root").onclick=favPaneClicks;
  /* la barre du bas ne s'affiche que sur l'accueil ; la ville 3D se met en pause dès qu'elle n'est plus visible */
  if(window.MutationObserver){ var mo=new MutationObserver(v3Sync); ["u-pg","u-det","u-pk","u-item","u-asc"].forEach(function(id){ var e=$(id); if(e) mo.observe(e,{attributes:true,attributeFilter:["class"]}); }); }
  try{ HERO.io=new IntersectionObserver(function(en){ HERO.vis=!!(en[0]&&en[0].isIntersecting); heroKick(); },{root:$("u-scroll"),threshold:0.05}); HERO.io.observe($("h-livec")); }catch(_){ HERO.vis=true; }
  document.addEventListener("visibilitychange",function(){ heroKick(); });
  window.addEventListener("resize",function(){ heroResize(); moveTabi(); });
}
function v3Sync(){
  var r=$("sgu"); if(!r) return; var cov=!!(ui.pg||ui.det||ui.pk||ui.item);
  r.classList.toggle("bb-hide",cov); heroKick();
}
function v3Open(){
  var r=$("sgu"); MAIN.on=true; r.classList.add("main"); hello();
  liveCard(); clearInterval(MAIN.lt); MAIN.lt=setInterval(function(){ if(ui.open&&!document.hidden) liveCard(); },2000);
  setHomeTab(ui.htab||"svc",true); v3Sync();
  setTimeout(function(){ icons3d(); },120);
  aerials(); heroStart(); parkClassic();
}
function v3Close(){ clearInterval(MAIN.lt); dashStop(); heroStop(); exitSearch(true); }
function hello(){
  var h=new Date().getHours(), g=h<5?"Bonne nuit":h<12?"Bonjour":h<18?"Bon après-midi":"Bonsoir", n="";
  try{ var u=JSON.parse(localStorage.getItem("sg_user")||"{}"); n=String(u.first_name||u.prenom||u.firstName||"").trim().split(/\s+/)[0]||""; }catch(_){}
  var e=$("h-hello"); if(e) e.textContent=g+(n?" "+n:"");
}
/* l'ancien accueil (et sa scène 3D) reste derrière : on bascule l'app sur la carte pour ne pas faire tourner une scène invisible */
function parkClassic(){ try{ if(typeof St!=="undefined"&&St&&/^(home|favs|info)$/.test(St.curView||"")&&typeof switchView==="function"){ window.__sgPark=1; try{ switchView("map"); } finally { setTimeout(function(){ window.__sgPark=0; },60); } } }catch(_){} }
/* ouvrir une partie de l'application d'origine (carte GPS, recherche, arrêts favoris, compte, cockpit 3D) */
/* v118 · « Mon compte & Premium » = page du NOUVEAU menu (plus de renvoi vers l'ancienne app) */
function openAccount(){
  try{ if(window.sgRefreshAccount) window.sgRefreshAccount(); }catch(_){}
  var F=[["first","Prénom","acc-first","text","given-name","Ton prénom"],["last","Nom","acc-last","text","family-name","Ton nom"],["birth","Date de naissance","acc-birth","date","bday",""],["email","Email","acc-email","email","email","prenom@email.com"],["phone","Téléphone","acc-phone","tel","tel","06 12 34 56 78"],["address","Adresse","acc-address","text","address-line1","12 rue de la Paix"],["city","Ville","acc-city","text","address-level2","Strasbourg"]];
  var PF=[["pref-geo","Localisation en temps réel","Votre position sur la carte"],["pref-notif","Notifications de trafic","Alertes bus, tram et routes"],["pref-autosave","Sauvegarde automatique","Profil et favoris conservés"]];
  function cv(id){ var e=document.getElementById(id); return e?e.value:""; }
  function ck(id){ var e=document.getElementById(id); return !!(e&&e.checked); }
  var prem=false; try{ prem=!!(window.sgPremActive&&window.sgPremActive()); }catch(_){}
  var mail=cv("acc-email");
  var nm=(cv("acc-first")+" "+cv("acc-last")).trim(), ini=((cv("acc-first")[0]||"")+(cv("acc-last")[0]||"")||(mail[0]||"S")).toUpperCase();
  var hero='<div class="ac-hero"><div class="ac-av" aria-hidden="true">'+esc(ini)+'</div><div class="ac-t"><b class="ac-n">'+esc(nm||"Mon profil")+'</b><span class="ac-m">'+esc(mail||"Connecté")+'</span><span class="ac-b'+(prem?"":" fr")+'"><i></i>'+(prem?"Premium":"Compte gratuit")+'</span></div></div>';
  var h=hero+'<div class="s-grp"><div class="s-h">Premium</div><div class="s-card"><button type="button" class="s-row" data-ua="prem"><div><b>'+(prem?"Strass Go Premium actif":"Passer à Strass Go Premium")+'</b><span>'+(prem?"Merci pour votre soutien":"Favoris illimités et fonctions avancées")+'</span></div>'+(prem?'<i class="s-ok">✓</i>':'<span class="s-btn">Découvrir</span>')+'</button></div></div>'+
   '<div class="s-grp"><div class="s-h">Mon profil</div><div class="s-card ua-form">'+F.map(function(f){ return '<label class="ua-f"><span>'+f[1]+'</span><input id="ua-'+f[0]+'" type="'+f[3]+'" autocomplete="'+f[4]+'" placeholder="'+f[5]+'" value="'+esc(cv(f[2]))+'"></label>'; }).join("")+'</div></div>'+
   '<div class="s-grp"><div class="s-h">Paramètres de l\'application</div><div class="s-card">'+PF.map(function(x){ var on=ck(x[0]); return '<button type="button" class="s-row" role="switch" aria-checked="'+(on?"true":"false")+'" data-ua="'+x[0]+'"><div><b>'+x[1]+'</b><span>'+x[2]+'</span></div><i class="s-sw'+(on?" on":"")+'"></i></button>'; }).join("")+'</div></div>'+
   '<div class="s-grp"><button type="button" class="u-btn dark ua-save" data-ua="save">Enregistrer mon profil</button></div>'+
   '<div class="s-grp"><div class="s-card"><button type="button" class="s-row" data-ua="back"><div><b>Tous les réglages</b><span>Apparence, alertes, favoris, carte</span></div>'+CHEV+'</button></div></div>'+
   '<div class="s-grp"><div class="s-card s-out"><button type="button" class="s-row s-logout" data-ua="logout"><div><b>Se déconnecter</b><span>'+esc(mail||"Quitter votre compte sur cet appareil")+'</span></div></button></div></div>'+
   '<div class="h-foot">Services de Strasbourg · Strass Go<br><span class="u-adm">By Brice Jct · Alpha OS · Strasbourg</span></div>';
  openPg("set","Mon compte",h);
  var body=$("u-pgbody"); var box=body.firstChild?body:null; if(!box) return;
  var lo=0;
  body.querySelectorAll("[data-ua]").forEach(function(b){ b.addEventListener("click",function(){
    var k=b.getAttribute("data-ua");
    if(k==="prem"){ try{ if(window.sgPaywall) window.sgPaywall(); else toast("Premium bientôt disponible"); }catch(_){ toast("Premium bientôt disponible"); } return; }
    if(k==="back"){ openSettings(); return; }
    if(k==="save"){ F.forEach(function(f){ var d=document.getElementById(f[2]), u=document.getElementById("ua-"+f[0]); if(d&&u){ d.value=u.value; try{ d.dispatchEvent(new Event("input",{bubbles:true})); d.dispatchEvent(new Event("change",{bubbles:true})); }catch(_){} } });
      var sv=document.getElementById("acc-save"); if(sv) sv.click(); else toast("Enregistrement indisponible"); return; }
    if(k==="logout"){ if(!lo){ lo=1; b.querySelector("b").textContent="Touchez encore pour confirmer"; setTimeout(function(){ lo=0; try{ b.querySelector("b").textContent="Se déconnecter"; }catch(_){} },5000); return; } lo=0; try{ window.SGLogout&&window.SGLogout(); }catch(_){} return; }
    var c=document.getElementById(k); if(c){ c.checked=!c.checked; try{ c.dispatchEvent(new Event("change",{bubbles:true})); }catch(_){} var on=c.checked; b.setAttribute("aria-checked",on?"true":"false"); var sw=b.querySelector(".s-sw"); if(sw) sw.classList.toggle("on",on); }
  }); });
}
function classicGo(view){
  /* v11 · la carte = la NOUVELLE carte de la ville (plus jamais l'ancienne app) */
  if(view==="map"){ try{ openDet("_carte"); }catch(_){} return; }
  /* v118 · tout reste dans le NOUVEAU menu : plus de bascule vers l'ancienne app */
  if(view==="favs"){ try{ openFavs(); return; }catch(_){} }
  if(view==="search"){ try{ closePg(); enterSearch(); return; }catch(_){} }
  if(view==="info"){ try{ openAccount(); return; }catch(_){} }
  MAIN.classic=true; close(true);
  setTimeout(function(){ try{ if(typeof switchView==="function") switchView(view==="search"?"search":view); }catch(_){} },80);
}
/* nouveau menu principal : ouvert après la connexion, refermé si l'on se déconnecte */
function mainWatch(){
  if(MAIN.watch) return; MAIN.watch=true;
  var land=document.getElementById("landing");
  function entered(){ if(!window.__sgBooted) return false; if(!land) return true; return land.style.display==="none"||land.classList.contains("hide"); }
  function check(){ if(entered()){ if(!ui.open&&!MAIN.classic) open(); } else if(ui.open){ MAIN.classic=false; close(false); } }
  if(land&&window.MutationObserver) new MutationObserver(check).observe(land,{attributes:true,attributeFilter:["class","style"]});
  var n=0, iv=setInterval(function(){ n++; if(entered()||n>40){ clearInterval(iv); check(); } },400);
  /* l'onglet « Accueil » de l'app ramène au nouveau menu */
  document.addEventListener("click",function(e){ var t=e.target&&e.target.closest&&e.target.closest('.nbtab[data-view="home"]'); if(!t||!entered()) return;
    e.preventDefault(); e.stopPropagation(); MAIN.classic=false; open(); },true);
}

/* ── onglets Services · Dashboard · Favoris ── */
function setHomeTab(t,quiet){
  ui.htab=t; var bs=document.querySelectorAll("#h-tabs [data-ht]"); for(var i=0;i<bs.length;i++){ var on=bs[i].getAttribute("data-ht")===t; bs[i].classList.toggle("on",on); bs[i].setAttribute("aria-selected",on?"true":"false"); }
  ["svc","dash","fav"].forEach(function(k){ var p=$("h-p-"+k); if(p) p.classList.toggle("on",k===t); });
  moveTabi();
  if(t==="dash") dashOpen(); else dashStop();
  if(t==="fav") favPane();
  if(t!=="svc") exitSearch(true);
}
function moveTabi(){ var b=document.querySelector("#h-tabs [data-ht].on"), i=$("h-tabi"); if(!b||!i) return; i.style.width=b.offsetWidth+"px"; i.style.transform="translateX("+b.offsetLeft+"px)"; }
function scrollToTabs(){ var t=$("h-tabs"), sc=$("u-scroll"); if(t&&sc) sc.scrollTo({top:Math.max(0,t.offsetTop-8),behavior:"smooth"}); }
function openLayerSolo(id){ openDet("_carte",{direct:true}); try{ if(ui.det&&ui.det.s.m==="multi") quickPick(id); }catch(_){} }

/* ── recherche (bouton « Rechercher » de la barre du bas) ── */
function enterSearch(fromFocus){
  var r=$("sgu"); if(ui.htab!=="svc") setHomeTab("svc"); r.classList.add("srch");
  var sc=$("u-scroll"), p=$("h-p-svc"); if(sc&&p) sc.scrollTo({top:p.offsetTop,behavior:fromFocus?"auto":"smooth"});
  if(!fromFocus) setTimeout(function(){ try{ $("h-q").focus(); }catch(_){} },fromFocus?0:260);
}
function exitSearch(quiet){
  var r=$("sgu"); if(!r||!r.classList.contains("srch")) return; r.classList.remove("srch");
  var q=$("h-q"); if(q){ q.value=""; try{ q.blur(); }catch(_){} } var s=$("h-sin"); if(s) s.classList.remove("has"); try{ filterHome(""); }catch(_){}
}

/* ── carte « en direct » : résumé réel du réseau ── */
var LNS=["A","B","C","D","E","F"];
function lineStats(){
  var o={}; LNS.forEach(function(l){ o[l]={mv:0,wt:0}; }); if(!appLive()) return o; var now=Date.now();
  St.journeys.forEach(function(j){ if(j.mode!=="tram"||!j.calls||!j.calls.length) return; var l=String(j.line||"").toUpperCase(); if(!o[l]) return;
    var a=j.calls[0].t, z=j.calls[j.calls.length-1].t; if(a<=now&&now<z) o[l].mv++; else if(a>now) o[l].wt++; });
  return o;
}
var LC_CACHE={t:0};
function liveCard(){
  var ls=$("h-ls"); if(!ls) return; var t=svcState("tram"), b=svcState("bus");
  var d=new Date(); var ck=$("h-lclk"); if(ck) ck.textContent=("0"+d.getHours()).slice(-2)+":"+("0"+d.getMinutes()).slice(-2);
  if(!t||!t.known){ ls.textContent=t&&t.err?"Flux CTS momentanément indisponible · nouvel essai automatique":"Connexion au réseau CTS…"; }
  else { var p=[]; p.push(t.mv?t.mv+" tram"+(t.mv>1?"s":"")+" en route":"Trams : "+(t.first?"reprise à "+hhm(t.first):"service terminé"));
    p.push(b.mv?b.mv+" bus en route":"Bus : "+(b.first?"reprise à "+hhm(b.first):"service terminé")); ls.textContent=p.join(" · "); }
  var st=lineStats(), sg=$("h-lseg");
  /* état de chaque ligne : vert = au moins 1 véhicule en route · orange = seulement au départ · rouge = aucun (service arrêté) · gris = flux pas encore reçu */
  function stOf(c,known){ return !known?"u":(c.mv>0?"g":(c.wt>0?"o":"r")); }
  function lbl(s,c,what){ return s==="g"?c.mv+" "+what+" en route":(s==="o"?"aucun en route, "+c.wt+" au départ":(s==="r"?"aucun en circulation":"données en cours de chargement")); }
  var known=!!(t&&t.known);
  if(sg){ var h=LNS.map(function(l){ var c=st[l], col=lineCol(l,"tram"), s=stOf(c,known);
      return '<button type="button" class="h-sg'+(s==="g"?" on":"")+'" data-ln="'+l+'" style="--c:'+col+'" aria-label="Tram '+l+' : '+lbl(s,c,"tram"+(c.mv>1?"s":""))+'"><i></i><b><em class="h-st '+s+'"></em>'+l+'</b><span>'+(s==="u"?"…":c.mv+'<small> rame'+(c.mv>1?"s":"")+'</small>')+'</span></button>'; }).join("");
    var bc=b?{mv:b.mv,wt:b.wt}:{mv:0,wt:0}, bs=stOf(bc,!!(b&&b.known));
    h+='<button type="button" class="h-sg h-sgbus'+(bs==="g"?" on":"")+'" data-ln="BUS" style="--c:var(--ink)" aria-label="Bus CTS : '+lbl(bs,bc,"bus")+'"><i></i><b><em class="h-st '+bs+'"></em>Bus</b><span>'+(bs==="u"?"…":bc.mv+'<small> bus</small>')+'</span></button>';
    sg.innerHTML=h; }
  /* badges : info trafic CTS + météo (rafraîchis toutes les 2 min) */
  if(Date.now()-LC_CACHE.t>120000){ LC_CACHE.t=Date.now();
    var sc=svById("_cts"), sm=svById("_meteo");
    Promise.all([sc?summary(sc).catch(function(){ return null; }):null, sm?summary(sm).catch(function(){ return null; }):null]).then(function(a){ if(a[0]) LC_CACHE.cts=a[0]; if(a[1]) LC_CACHE.wx=a[1]; if(!a[0]||!a[1]) LC_CACHE.t=Date.now()-90000; paintBadges(); });
  } else paintBadges();
}
function paintBadges(){
  var w=$("h-lbdg"); if(!w) return; var h="";
  /* chip trafic dans h-lbdg (ancien rôle du bouton h-ltr) */
  var okc=!!LC_CACHE.cts&&/^✅/.test(LC_CACHE.cts);
  var warn=!!LC_CACHE.cts&&!okc;
  var ct=LC_CACHE.cts?String(LC_CACHE.cts).replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]/gu,"").trim():"";
  var lab=ct||"Infos trafic";
  h='<button type="button" class="h-bd cts'+(warn?" warn":"")+(okc?" okc":"")+((!LC_CACHE.cts)?" empty":"")+'" data-go="_cts">'+IC.gauge+' <span>'+esc(lab)+'</span></button>';
  /* bouton météo dans h-lact : mettre à jour icône + température */
  var wb=$("h-wbtn"), wt=$("h-wtemp");
  if(wb&&LC_CACHE.wx){
    var wxp=String(LC_CACHE.wx).split(" · ");
    var temp=wxp[0]?wxp[0].replace(/[^0-9°\-+]/g,"").trim():"";
    if(wt&&temp) wt.textContent=temp||"—°";
    wb.title=wxp.slice(0,2).join(" · ")||"";
  }
  if(w.innerHTML!==h) w.innerHTML=h;
}

/* ══════════ LA VILLE EN 3D (three.js / WebGL) ══════════
   dalle texturée avec l'imagerie satellite (même source que l'accueil d'origine), vrais tracés de tram (St.tramLines),
   trams et bus à leur position calculée par l'app (St.vpos), cathédrale en repère ; pause automatique hors écran */
var HERO={vis:true,fail:false,run:false,raf:0,rd:null};
function heroStart(){
  var host=$("h-3d"); if(!host||HERO.fail) return;
  if(HERO.rd){ heroResize(); heroKick(); return; }
  if(HERO.loading) return; HERO.loading=1;
  withThree(function(T){ HERO.loading=0; if(HERO.rd) return; try{ heroBuild(T,host); heroKick(); }catch(e){ HERO.fail=true; host.classList.add("fail"); } });
}
function heroBuild(T,host){
  var w=Math.max(200,host.clientWidth||360), h=Math.max(120,host.clientHeight||180);
  var rd=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:"low-power"});
  rd.setPixelRatio(Math.min(window.devicePixelRatio||1,1.75)); rd.setSize(w,h,false); rd.setClearColor(0x000000,0);
  if(T.sRGBEncoding) rd.outputEncoding=T.sRGBEncoding; if(T.ACESFilmicToneMapping){ rd.toneMapping=T.ACESFilmicToneMapping; rd.toneMappingExposure=1.08; }
  rd.domElement.className="h-3dc"; host.appendChild(rd.domElement);
  rd.domElement.addEventListener("webglcontextlost",function(e){ e.preventDefault(); heroStop(); HERO.fail=true; host.classList.add("fail"); });
  var sc=new T.Scene(); sc.fog=new T.FogExp2(0x050506,0.052);
  var cam=new T.PerspectiveCamera(30,w/h,0.1,90);
  /* géoréférencement (tuiles Web Mercator z15, 6×4 autour du centre-ville) */
  var Z=15,NX=6,NY=4,TS=256,N2=Math.pow(2,Z),CLat=48.5835,CLon=7.7452;
  function lx(lon){ return (lon+180)/360*N2; } function ly(lat){ var r=lat*Math.PI/180; return (1-Math.log(Math.tan(r)+1/Math.cos(r))/Math.PI)/2*N2; }
  var X0=Math.floor(lx(CLon)-NX/2), Y0=Math.floor(ly(CLat)-NY/2), CW=NX*TS, CH=NY*TS, PW=12, PD=PW*CH/CW;
  function pj(lat,lon){ var px=(lx(lon)-X0)/NX, py=(ly(lat)-Y0)/NY; return {x:(px-.5)*PW,z:(py-.5)*PD,ok:px>=.01&&px<=.99&&py>=.01&&py<=.99}; }
  var cv=document.createElement("canvas"); cv.width=CW; cv.height=CH; var cx=cv.getContext("2d");
  var g0=cx.createLinearGradient(0,0,CW,CH); g0.addColorStop(0,"#15161a"); g0.addColorStop(1,"#0b0c0f"); cx.fillStyle=g0; cx.fillRect(0,0,CW,CH);
  var tex=new T.CanvasTexture(cv); if(T.sRGBEncoding) tex.encoding=T.sRGBEncoding; try{ tex.anisotropy=Math.min(8,rd.capabilities.getMaxAnisotropy()); }catch(_){}
  var top=new T.MeshStandardMaterial({map:tex,roughness:.95,metalness:0}), side=new T.MeshStandardMaterial({color:0x101114,roughness:.9});
  var slab=new T.Mesh(new T.BoxGeometry(PW,0.24,PD),[side,side,top,side,side,side]); slab.position.y=-0.12; sc.add(slab);
  /* imagerie satellite (réelle) */
  (function(){ var n=0, ok=0, tot=NX*NY;
    function done(){ if(++n<tot) return; if(ok<tot*.5) return;
      try{ cx.getImageData(0,0,1,1); }catch(e){ return; }
      try{ cx.globalCompositeOperation="saturation"; cx.globalAlpha=.42; cx.fillStyle="hsl(0,0%,50%)"; cx.fillRect(0,0,CW,CH); }catch(_){}
      cx.globalCompositeOperation="source-over"; cx.globalAlpha=1; cx.fillStyle="rgba(4,4,6,.30)"; cx.fillRect(0,0,CW,CH);
      var vg=cx.createRadialGradient(CW/2,CH/2,CH*.30,CW/2,CH/2,CW*.70); vg.addColorStop(0,"rgba(0,0,0,0)"); vg.addColorStop(1,"rgba(0,0,0,.55)"); cx.fillStyle=vg; cx.fillRect(0,0,CW,CH);
      tex.needsUpdate=true; HERO.sat=1; heroKick(); }
    for(var yy=0;yy<NY;yy++) for(var xx=0;xx<NX;xx++) (function(xx,yy){ var im=new Image(); im.crossOrigin="anonymous";
      im.onload=function(){ try{ cx.drawImage(im,xx*TS,yy*TS); ok++; }catch(_){} done(); }; im.onerror=done;
      im.src="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/"+Z+"/"+(Y0+yy)+"/"+(X0+xx); })(xx,yy);
  })();
  sc.add(new T.HemisphereLight(0xffffff,0x1a1a20,0.95));
  var dl=new T.DirectionalLight(0xfff3e8,0.75); dl.position.set(-5,9,6); sc.add(dl);
  /* cathédrale (repère) */
  var cq=pj(48.5819,7.7509), cat=new T.Group(); cat.position.set(cq.x,0,cq.z); sc.add(cat);
  var stone=new T.MeshStandardMaterial({color:0xc98a72,roughness:.7,emissive:0x2a0c06,emissiveIntensity:.35});
  var nave=new T.Mesh(new T.BoxGeometry(.36,.16,.15),stone); nave.position.set(.06,.08,0); cat.add(nave);
  var tw=new T.Mesh(new T.BoxGeometry(.09,.36,.09),stone); tw.position.set(-.14,.18,-.03); cat.add(tw);
  var sp=new T.Mesh(new T.ConeGeometry(.045,.24,8),stone); sp.position.set(-.14,.48,-.03); cat.add(sp);
  /* halos (sprite) */
  var gc=document.createElement("canvas"); gc.width=gc.height=64; var gx=gc.getContext("2d"), rg=gx.createRadialGradient(32,32,0,32,32,32);
  rg.addColorStop(0,"rgba(255,255,255,1)"); rg.addColorStop(.25,"rgba(255,255,255,.55)"); rg.addColorStop(1,"rgba(255,255,255,0)"); gx.fillStyle=rg; gx.fillRect(0,0,64,64);
  var glowTex=new T.CanvasTexture(gc);
  function glow(col,s,op){ var m=new T.SpriteMaterial({map:glowTex,color:col,transparent:true,opacity:op==null?.8:op,depthWrite:false,blending:T.AdditiveBlending}); var g=new T.Sprite(m); g.scale.set(s,s,1); return g; }
  var cg=glow(0xffb070,.9,.55); cg.position.set(-.14,.42,-.03); cat.add(cg);
  var linesG=new T.Group(); sc.add(linesG); var vehG=new T.Group(); sc.add(vehG);
  HERO={T:T,rd:rd,sc:sc,cam:cam,host:host,pj:pj,linesG:linesG,vehG:vehG,glow:glow,vm:new Map(),lnSig:"",vis:HERO.vis,run:false,raf:0,t0:performance.now(),last:0,lastV:0,PW:PW,PD:PD,fail:false,io:HERO.io};
  heroLines(); heroResize();
}
/* vrais tracés des lignes de tram, découpés à la dalle */
function heroLines(){
  var H=HERO; if(!H.rd) return; var T=H.T, TL=tramLinesNow(); var sig=TL.src+":"+TL.lines.length; if(sig===H.lnSig||!TL.lines.length) return; H.lnSig=sig;
  while(H.linesG.children.length){ var c=H.linesG.children.pop(); try{ c.geometry.dispose(); c.material.dispose(); }catch(_){} }
  TL.lines.forEach(function(ln){ var ll=ln.ll||ln.pts||[], col=new T.Color(ln.color||"#E2001A"), run=[];
    function flush(){ if(run.length>=2){
        var pts=run.map(function(p){ return new T.Vector3(p.x,0.03,p.z); }), cu=new T.CatmullRomCurve3(pts,false,"centripetal"), seg=Math.min(600,pts.length*4);
        H.linesG.add(new T.Mesh(new T.TubeGeometry(cu,seg,0.03,6,false),new T.MeshBasicMaterial({color:col,toneMapped:false})));
        H.linesG.add(new T.Mesh(new T.TubeGeometry(cu,seg,0.08,6,false),new T.MeshBasicMaterial({color:col,toneMapped:false,transparent:true,opacity:.16,blending:T.AdditiveBlending,depthWrite:false}))); }
      run=[]; }
    ll.forEach(function(p){ var la=Array.isArray(p)?p[0]:p.lat, lo=Array.isArray(p)?p[1]:(p.lng!=null?p.lng:p.lon); var q=H.pj(la,lo); if(q.ok) run.push(q); else flush(); }); flush(); });
}
/* trams et bus : positions de l'app (St.vpos), lissées à l'écran */
function heroVehicles(now){
  var H=HERO, T=H.T; if(!appLive()) return; var seen={}, t=Date.now();
  St.journeys.forEach(function(j){ if(!j.calls||!j.calls.length) return; var a=j.calls[0].t, z=j.calls[j.calls.length-1].t; if(!(a<=t&&t<z)) return;
    var p=vehPos(j,t); if(!p) return; var q=H.pj(p[0],p[1]); if(!q.ok) return; seen[j.key]=1; var v=H.vm.get(j.key), tram=j.mode==="tram";
    if(!v){ var g=new T.Group(), col=new T.Color(lineCol(j.line,j.mode));
      if(tram){ var bd=new T.Mesh(new T.BoxGeometry(.2,.06,.065),new T.MeshStandardMaterial({color:0xf4f4f6,roughness:.35,emissive:col,emissiveIntensity:.25})); bd.position.y=.05; g.add(bd);
        var st=new T.Mesh(new T.BoxGeometry(.205,.018,.068),new T.MeshBasicMaterial({color:col})); st.position.y=.03; g.add(st); var gl=H.glow(col,.42,.75); gl.position.y=.07; g.add(gl); }
      else { var bb=new T.Mesh(new T.SphereGeometry(.028,10,8),new T.MeshBasicMaterial({color:0xffffff})); bb.position.y=.04; g.add(bb); var g2=H.glow(0xffffff,.16,.45); g2.position.y=.05; g.add(g2); }
      g.position.set(q.x,0,q.z); H.vehG.add(g); v={g:g,tx:q.x,tz:q.z,tram:tram}; H.vm.set(j.key,v); }
    else { var dx=q.x-v.tx, dz=q.z-v.tz; if(v.tram&&(dx*dx+dz*dz)>1e-7) v.yaw=Math.atan2(-dz,dx); v.tx=q.x; v.tz=q.z; } });
  H.vm.forEach(function(v,k){ if(!seen[k]){ H.vehG.remove(v.g); H.vm.delete(k); } });
}
function heroFrame(now){
  var H=HERO; H.raf=0; if(!H.run) return; H.raf=requestAnimationFrame(heroFrame);
  if(now-H.last<33) return; var dt=Math.min(.1,(now-(H.last||now))/1000); H.last=now; var t=(now-H.t0)/1000;
  if(now-H.lastV>500){ H.lastV=now; heroLines(); heroVehicles(now); }
  var k=Math.min(1,dt*3.2); H.vm.forEach(function(v){ v.g.position.x+=(v.tx-v.g.position.x)*k; v.g.position.z+=(v.tz-v.g.position.z)*k; if(v.yaw!=null){ var dy=v.yaw-v.g.rotation.y; dy=Math.atan2(Math.sin(dy),Math.cos(dy)); v.g.rotation.y+=dy*k; } });
  var calm=PR.calm||(window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  var az=calm?0:Math.sin(t*.07)*.2, el=0.92+(calm?0:Math.sin(t*.11)*.03), R=10.4;
  H.cam.position.set(Math.sin(az)*R*Math.cos(el)*.86,R*Math.sin(el)*.86,Math.cos(az)*R*Math.cos(el)*.86); H.cam.lookAt(0,0,0.35);
  H.rd.render(H.sc,H.cam);
}
function heroOK(){ return !!(HERO.rd&&!HERO.fail&&ui.open&&!document.hidden&&HERO.vis!==false&&!(ui.pg||ui.det||ui.item||ui.pk)); }
function heroKick(){ if(!HERO.rd) return; if(heroOK()){ if(!HERO.run){ HERO.run=true; HERO.last=0; HERO.raf=requestAnimationFrame(heroFrame); } } else heroStop(); }
function heroStop(){ if(HERO.raf) cancelAnimationFrame(HERO.raf); HERO.raf=0; HERO.run=false; }
function heroResize(){ var H=HERO; if(!H.rd||!H.host) return; var w=Math.max(200,H.host.clientWidth||360), h=Math.max(120,H.host.clientHeight||180); H.rd.setSize(w,h,false); H.cam.aspect=w/h; H.cam.updateProjectionMatrix(); }

/* ══════════ ICÔNES 3D (three.js, rendues une fois en images) - style « Uber » ══════════ */
var ICO={}, ICOK={"_carte":"map","duree-dattente-aux-mairies-en-temps-reel":"mairie","occupation-parkings-temps-reel":"parking","velhop_gbfs":"bike","_cts":"tram","sirac_flux_trafic":"light","_cams":"cam",
  "prix-des-carburants-en-france-flux-instantane-v2":"fuel","viabilite-hivernale-etat-de-traitement-du-reseau-routier":"snow","_meteo":"sun","_air":"leaf","deci_pei":"hydrant","equipement_sport":"ball","parcelles_cadastrales":"plot",
  "point_apport_volontaire":"bin","patrimoine_arbore":"tree","autopartage_gbfs":"car","_apod":"planet","_epic":"planet","_spacex":"planet","_park":"parking","alertes-de-circulation":"warn","frequentation-en-temps-reel-des-piscines":"pool","frequentation-en-temps-reel-patinoire-iceberg":"snow","_pr":"parking","_stops":"stop","_live":"tram","stationnement-velo":"bike","amg_cycl_bnac":"bike"};
function icoKey(id){ return ICOK[id]||""; }
function setIco(el,id,e){ if(!el) return; el.innerHTML=icoHTML(id,esc(e||"")); el.classList.add("u-3d"); applyIcons(el); }
function applyIcons(root){ var ims=(root||document).querySelectorAll("#sgu img[data-ic]"); for(var i=0;i<ims.length;i++){ var k=ims[i].getAttribute("data-ic"); if(ICO[k]&&ims[i].getAttribute("src")!==ICO[k]){ ims[i].src=ICO[k]; ims[i].classList.add("ok"); } } }
function icons3d(){
  if(ICO._done){ applyIcons(); return; } if(ICO._busy) return; ICO._busy=1;
  if(PR.calm===undefined){}
  withThree(function(T){ try{ buildIcons(T); }catch(_){} ICO._busy=0; ICO._done=1; applyIcons(); });
}
function buildIcons(T){
  var S=288, rd=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true}); rd.setPixelRatio(1); rd.setSize(S,S,false); rd.setClearColor(0x000000,0); rd.shadowMap.enabled=true; rd.shadowMap.type=T.PCFSoftShadowMap;
  if(T.sRGBEncoding) rd.outputEncoding=T.sRGBEncoding;
  var cam=new T.PerspectiveCamera(26,1,.1,60); cam.position.set(3.1,2.5,4.1); cam.lookAt(0,.42,0);
  function CL(c){ var k=new T.Color(c); if(k.convertSRGBToLinear) k.convertSRGBToLinear(); return k; }
  function M(c,r,m,e,ei){ var o={color:CL(c),roughness:r==null?.42:r,metalness:m==null?.05:m,clearcoat:.6,clearcoatRoughness:.22}; if(e!=null){ o.emissive=CL(e); o.emissiveIntensity=ei==null?.6:ei; } return new T.MeshPhysicalMaterial(o); }
  function B(g,mat,w,h,d,x,y,z){ var m=new T.Mesh(new T.BoxGeometry(w,h,d),mat); m.position.set(x||0,y||0,z||0); g.add(m); return m; }
  function C(g,mat,rt,rb,h,x,y,z,seg){ var m=new T.Mesh(new T.CylinderGeometry(rt,rb,h,seg||28),mat); m.position.set(x||0,y||0,z||0); g.add(m); return m; }
  function Sp(g,mat,r,x,y,z){ var m=new T.Mesh(new T.SphereGeometry(r,28,20),mat); m.position.set(x||0,y||0,z||0); g.add(m); return m; }
  function txt(s,bg,fg,w,h,fs){ var c=document.createElement("canvas"); c.width=w||128; c.height=h||128; var x=c.getContext("2d"); x.fillStyle=bg; x.fillRect(0,0,c.width,c.height); x.fillStyle=fg; x.font="900 "+(fs||96)+"px -apple-system,Segoe UI,Roboto,Arial"; x.textAlign="center"; x.textBaseline="middle"; x.fillText(s,c.width/2,c.height/2+6); var t=new T.CanvasTexture(c); if(T.sRGBEncoding) t.encoding=T.sRGBEncoding; return t; }
  var RED=0xC1121F, WHITE=0xF5F5F7, DARK=0x1D1D21, GREY=0x9A9AA2;
  var MOD={
    city:function(g){ B(g,M(0xECECEF),.55,1.0,.55,-.42,.5,.1); B(g,M(0xD9D9DE),.5,.7,.5,.2,.35,-.25); B(g,M(RED,.5),.62,.52,.52,.32,.26,.42); var rf=new T.Mesh(new T.ConeGeometry(.46,.34,4),M(0x8E0D14,.6)); rf.rotation.y=Math.PI/4; rf.position.set(.32,.69,.42); g.add(rf);
      for(var i=0;i<4;i++) B(g,M(0x2B5C9E,.2,.3),.12,.12,.02,-.53+(i%2)*.2,.55+Math.floor(i/2)*.26,.38); var tr=C(g,M(0x8a5a2b),.04,.05,.2,-.05,.1,.62); var tc=new T.Mesh(new T.ConeGeometry(.17,.42,14),M(0x2E9E55,.6)); tc.position.set(-.05,.4,.62); g.add(tc); },
    gauge:function(g){ var cols=[0x22B05A,0xF2A516,RED]; for(var i=0;i<3;i++){ var t=new T.Mesh(new T.TorusGeometry(.72,.15,16,40,Math.PI/3-.04),M(cols[i],.45)); t.rotation.z=Math.PI-(i+1)*Math.PI/3+.02; t.position.y=.25; g.add(t); }
      var nd=B(g,M(DARK,.4),.08,.66,.06,0,.55,.06); nd.geometry.translate(0,.3,0); nd.position.y=.25; nd.rotation.z=-.62; Sp(g,M(DARK,.35),.13,0,.25,.07); B(g,M(0xE5E5EA),1.9,.12,.5,0,.06,0); },
    star:function(g){ var sh=new T.Shape(); for(var i=0;i<10;i++){ var a=i/10*Math.PI*2+Math.PI/2, r=i%2?.38:.86; var x=Math.cos(a)*r, y=Math.sin(a)*r; if(i) sh.lineTo(x,y); else sh.moveTo(x,y); } sh.closePath();
      var ge=new T.ExtrudeGeometry(sh,{depth:.28,bevelEnabled:true,bevelThickness:.08,bevelSize:.06,bevelSegments:3}); ge.center(); var m=new T.Mesh(ge,M(0xFFC531,.32,.1,0x7a4a00,.18)); m.position.y=.7; m.rotation.y=-.35; g.add(m); },
    map:function(g){ var cols=[0xE9E3D3,0xD6E7F2,0xE9E3D3]; for(var i=0;i<3;i++){ var p=B(g,M(cols[i],.8),.5,.04,1.1,-.5+i*.5,.25,0); p.rotation.z=(i%2?-.32:.32); p.position.y=.25+(i%2?0:.08); }
      var ln=B(g,M(RED,.5),1.3,.045,.08,0,.38,.12); ln.rotation.y=.4; var pin=new T.Group(); Sp(pin,M(RED,.35),.2,0,.32,0); var cn=new T.Mesh(new T.ConeGeometry(.12,.3,16),M(RED,.35)); cn.rotation.z=Math.PI; cn.position.y=.12; pin.add(cn); Sp(pin,M(WHITE),.075,0,.33,.16); pin.position.set(.12,.4,-.1); g.add(pin); },
    mairie:function(g){ B(g,M(0xEDE7DE,.7),1.5,.12,.9,0,.06,0); B(g,M(0xF4F0EA,.6),1.3,.62,.7,0,.43,-.05); for(var i=0;i<4;i++) C(g,M(WHITE,.4),.06,.06,.62,-.45+i*.3,.43,.34,14);
      var pd=new T.Mesh(new T.CylinderGeometry(.6,.6,.84,3,1),M(0x8E0D14,.55)); pd.rotation.z=Math.PI/2; pd.rotation.y=Math.PI/2; pd.scale.set(1,1,.42); pd.position.set(0,.86,-.05); pd.rotation.x=Math.PI/2; g.add(pd);
      B(g,M(0xEDE7DE,.6),1.42,.06,.8,0,.75,-.05); C(g,M(GREY,.3,.6),.015,.015,.5,.0,1.24,-.05); var fl=B(g,M(RED,.5),.28,.16,.02,.14,1.38,-.05); },
    parking:function(g){ var tx=txt("P","#1F5FD8","#ffffff",128,128,104); var mat=[M(0x1A4FB8),M(0x1A4FB8),M(0x1A4FB8),M(0x1A4FB8),new T.MeshStandardMaterial({map:tx,roughness:.4}),M(0x1A4FB8)];
      var sg=new T.Mesh(new T.BoxGeometry(1,1,.16),mat); sg.position.y=.95; g.add(sg); C(g,M(GREY,.35,.6),.05,.05,.7,0,.35,-.02,14); B(g,M(0xD8D8DC),.6,.06,.4,0,.03,0); },
    bike:function(g){ var tm=M(DARK,.5); [-.5,.5].forEach(function(x){ var w=new T.Mesh(new T.TorusGeometry(.32,.05,10,32),tm); w.position.set(x,.37,0); g.add(w); C(g,M(GREY,.3,.6),.02,.02,.6,x,.37,0,8).rotation.z=Math.PI/2; });
      var fr=M(RED,.38); function bar(x1,y1,x2,y2){ var dx=x2-x1, dy=y2-y1, l=Math.sqrt(dx*dx+dy*dy), m=new T.Mesh(new T.CylinderGeometry(.04,.04,l,10),fr); m.position.set((x1+x2)/2,(y1+y2)/2,0); m.rotation.z=Math.atan2(dy,dx)-Math.PI/2; g.add(m); }
      bar(-.5,.37,-.05,.37); bar(-.05,.37,.32,.82); bar(-.5,.37,-.12,.8); bar(-.12,.8,.32,.82); bar(.32,.82,.5,.37); bar(-.05,.37,-.12,.8); B(g,M(DARK,.6),.26,.05,.1,-.14,.86,0); B(g,M(DARK,.5),.04,.04,.42,.36,.95,0); },
    tram:function(g){ var bd=M(WHITE,.32,.2), win=M(0x14171c,.12,.5), st=M(RED,.4);
      [-.5,.5].forEach(function(x){ B(g,bd,.96,.5,.52,x,.42,0); B(g,win,.86,.18,.53,x,.52,0); B(g,st,.96,.05,.535,x,.22,0); B(g,M(0xE6E6EA,.5),.7,.06,.36,x,.7,0); });
      var nz=new T.Mesh(new T.SphereGeometry(.26,20,14,0,Math.PI),bd); nz.rotation.y=Math.PI/2; nz.scale.set(.6,1,1); nz.position.set(.98,.42,0); g.add(nz); B(g,M(GREY,.4,.5),1.8,.05,.06,0,.13,.14); B(g,M(GREY,.4,.5),1.8,.05,.06,0,.13,-.14); },
    bus:function(g){ var bd=M(WHITE,.32,.2); B(g,bd,1.7,.62,.62,0,.45,0); B(g,M(0x14171c,.12,.5),1.5,.22,.63,-.04,.58,0); B(g,M(RED,.4),1.71,.06,.635,0,.27,0); B(g,M(0x14171c,.12,.5),.02,.42,.5,.86,.52,0);
      [-.52,.52].forEach(function(x){ [-.3,.3].forEach(function(z){ var w=C(g,M(DARK,.6),.14,.14,.08,x,.14,z,18); w.rotation.x=Math.PI/2; }); }); },
    light:function(g){ C(g,M(GREY,.35,.6),.05,.05,.7,0,.35,0,12); var bx=B(g,M(0x26262B,.5),.42,1.08,.36,0,1.12,0); [[0xff2d2d,1.45],[0xffb21a,1.12],[0x22d36b,.79]].forEach(function(c,i){ Sp(g,M(c[0],.3,0,c[0],i===2?1.1:.35),.12,0,c[1],.17); }); },
    cam:function(g){ C(g,M(GREY,.35,.6),.05,.05,.7,-.35,.55,0,12).rotation.z=.5; var bd=B(g,M(WHITE,.35),.95,.42,.42,.12,.95,0); bd.rotation.z=-.18; var ln=C(g,M(DARK,.2,.4),.16,.16,.12,.62,.86,0,24); ln.rotation.z=Math.PI/2-.18; Sp(g,M(RED,.3,0,RED,1),.05,-.2,1.12,.22); },
    fuel:function(g){ B(g,M(RED,.4),.72,1.15,.56,0,.62,0); B(g,M(0x14171c,.2,.4),.5,.3,.02,0,.92,.29); B(g,M(0xF2F2F4,.5),.82,.1,.62,0,1.24,0); B(g,M(0xD8D8DC),.95,.08,.7,0,.04,0);
      var hs=new T.Mesh(new T.TorusGeometry(.32,.04,8,24,Math.PI),M(DARK,.6)); hs.rotation.z=-Math.PI/2; hs.position.set(.42,.6,0); g.add(hs); B(g,M(DARK,.5),.12,.26,.12,.48,.28,0); },
    snow:function(g){ var m=M(0x6CC0FF,.3,.1,0x1E7BEA,.32); for(var i=0;i<3;i++){ var a=B(g,m,.1,1.5,.1,0,.85,0); a.rotation.z=i*Math.PI/3; for(var s=-1;s<=1;s+=2){ for(var k=0;k<2;k++){ var tw=B(g,m,.06,.34,.06,0,0,0); var r=.38+k*.22; tw.position.set(Math.sin(i*Math.PI/3)*-r*s,.85+Math.cos(i*Math.PI/3)*r*s,0); tw.rotation.z=i*Math.PI/3+(s>0?.7:-.7)*(k?1:-1); } } } },
    sun:function(g){ Sp(g,M(0xFFC531,.35,0,0xffa000,.55),.42,-.22,.95,-.1); for(var i=0;i<8;i++){ var r=B(g,M(0xFFC531,.35,0,0xffa000,.5),.08,.22,.08,0,0,0); var a=i/8*Math.PI*2; r.position.set(-.22+Math.cos(a)*.62,.95+Math.sin(a)*.62,-.1); r.rotation.z=a-Math.PI/2; }
      var cl=M(0xF7F7FA,.55); Sp(g,cl,.32,.2,.55,.25); Sp(g,cl,.24,-.18,.48,.3); Sp(g,cl,.26,.55,.48,.2); B(g,cl,.9,.3,.42,.18,.42,.25); },
    leaf:function(g){ var l=Sp(g,M(0x2FB35F,.45),.5,0,.8,0); l.scale.set(.62,1,.16); l.rotation.z=-.5; var l2=Sp(g,M(0x56CC7E,.45),.38,.42,.55,.05); l2.scale.set(.55,1,.15); l2.rotation.z=-1.1; C(g,M(0x1E7A42,.5),.03,.035,.7,-.18,.28,0,8).rotation.z=.3; },
    pin:function(g){ var p=new T.Group(); Sp(p,M(RED,.32),.46,0,.62,0); var cn=new T.Mesh(new T.ConeGeometry(.3,.68,24),M(RED,.32)); cn.rotation.z=Math.PI; cn.position.y=.12; p.add(cn); Sp(p,M(WHITE,.4),.17,0,.64,.36); p.position.y=.42; g.add(p); var sh=new T.Mesh(new T.CircleGeometry(.3,24),M(0xBDBDC4,.9)); sh.rotation.x=-Math.PI/2; sh.position.y=.01; g.add(sh); },
    warn:function(g){ var tx=txt("!","#ffffff","#1D1D21",128,128,96); var sh=new T.Shape(); sh.moveTo(0,.95); sh.lineTo(.85,-.55); sh.lineTo(-.85,-.55); sh.closePath(); var ge=new T.ExtrudeGeometry(sh,{depth:.16,bevelEnabled:true,bevelThickness:.05,bevelSize:.06,bevelSegments:2}); ge.center();
      var tr=new T.Mesh(ge,M(RED,.4)); tr.position.y=.85; g.add(tr); B(g,M(0xffffff,.35),.13,.46,.05,0,.98,.17); Sp(g,M(0xffffff,.35),.085,0,.5,.17); C(g,M(GREY,.4,.5),.045,.045,.4,0,.18,-.02,10); },
    pool:function(g){ var w=C(g,M(0x2FA6E8,.25,.1,0x0a4f7a,.25),.95,.95,.16,0,.08,0,40); var ring=new T.Mesh(new T.TorusGeometry(.42,.14,16,40),M(RED,.4)); ring.rotation.x=-Math.PI/2+.25; ring.position.y=.42; g.add(ring);
      for(var i=0;i<4;i++){ var s=new T.Mesh(new T.TorusGeometry(.42,.146,16,6,Math.PI/8),M(WHITE,.4)); s.rotation.x=-Math.PI/2+.25; s.rotation.z=i*Math.PI/2; s.position.y=.42; g.add(s); } },
    hydrant:function(g){ var r=M(RED,.38); C(g,r,.3,.34,.9,0,.5,0); Sp(g,r,.3,0,.98,0); C(g,r,.14,.14,.7,0,.6,0,18).rotation.z=Math.PI/2; C(g,M(0xF2F2F4,.4),.42,.42,.08,0,.06,0); C(g,M(0xF2F2F4,.4),.36,.36,.06,0,.86,0); },
    ball:function(g){ Sp(g,M(0xF07A1E,.6),.62,0,.68,0); var l=M(0x2A160A,.8); var t1=new T.Mesh(new T.TorusGeometry(.62,.025,8,48),l); t1.position.y=.68; g.add(t1); var t2=t1.clone(); t2.rotation.y=Math.PI/2; g.add(t2); var t3=new T.Mesh(new T.TorusGeometry(.62,.025,8,48),l); t3.rotation.x=Math.PI/2; t3.position.y=.68; g.add(t3); },
    plot:function(g){ B(g,M(0x5FB86F,.85),1.5,.1,1.1,0,.05,0); var e=M(0xffffff,.5); B(g,e,1.5,.03,.04,0,.12,.53); B(g,e,1.5,.03,.04,0,.12,-.53); B(g,e,.04,.03,1.1,.73,.12,0); B(g,e,.04,.03,1.1,-.73,.12,0);
      var rl=B(g,M(0xF2C230,.4),1.25,.06,.2,.05,.3,.15); rl.rotation.y=.45; for(var i=0;i<7;i++){ var tk=B(g,M(DARK,.5),.02,.02,.08,-.5+i*.17,.34,.15); tk.rotation.y=.45; } C(g,M(RED,.4),.04,.04,.5,-.5,.3,-.3,8); B(g,M(RED,.4),.24,.16,.02,-.38,.48,-.3); },
    bin:function(g){ C(g,M(0x2FA35A,.5),.42,.36,1.0,0,.52,0,30); C(g,M(0x23854A,.5),.46,.46,.1,0,1.06,0,30); var ar=new T.Mesh(new T.TorusGeometry(.22,.05,8,24,Math.PI*1.6),M(0xffffff,.5)); ar.position.set(0,.58,.4); g.add(ar); },
    tree:function(g){ C(g,M(0x8a5a2b,.7),.09,.12,.6,0,.3,0,12); Sp(g,M(0x2E9E55,.6),.5,0,.95,0); Sp(g,M(0x3DB868,.6),.36,.3,.82,.15); Sp(g,M(0x268A49,.6),.34,-.3,.8,-.1); },
    car:function(g){ B(g,M(RED,.35,.2),1.5,.36,.72,0,.4,0); var cb=B(g,M(RED,.35,.2),.82,.34,.66,-.08,.74,0); B(g,M(0x14171c,.12,.5),.84,.22,.68,-.08,.76,0);
      [-.48,.48].forEach(function(x){ [-.36,.36].forEach(function(z){ var w=C(g,M(DARK,.6),.17,.17,.12,x,.2,z,18); w.rotation.x=Math.PI/2; }); }); Sp(g,M(0xFFF2B0,.2,0,0xffe680,.8),.06,.75,.42,.24); Sp(g,M(0xFFF2B0,.2,0,0xffe680,.8),.06,.75,.42,-.24); },
    planet:function(g){ Sp(g,M(0xE8B04A,.6),.55,0,.75,0); var r=new T.Mesh(new T.TorusGeometry(.85,.07,10,60),M(0xD9C9A8,.5)); r.rotation.x=Math.PI/2-.45; r.rotation.y=.3; r.position.y=.75; g.add(r); Sp(g,M(0xffffff,.3,0,0xffffff,1),.04,.9,1.25,0); },
    stop:function(g){ C(g,M(GREY,.35,.6),.05,.05,1.2,0,.6,0,12); var tx=txt("H","#C1121F","#ffffff",128,128,90); var mt=[M(RED),M(RED),M(RED),M(RED),new T.MeshStandardMaterial({map:tx,roughness:.45}),M(RED)]; var sg=new T.Mesh(new T.BoxGeometry(.72,.62,.1),mt); sg.position.y=1.18; g.add(sg); B(g,M(0xF2F2F4,.5),.5,.32,.06,0,.66,.04); }
  };
  var shTex=(function(){ var c=document.createElement("canvas"); c.width=c.height=64; var x=c.getContext("2d"), r=x.createRadialGradient(32,32,0,32,32,32); r.addColorStop(0,"rgba(0,0,0,.45)"); r.addColorStop(1,"rgba(0,0,0,0)"); x.fillStyle=r; x.fillRect(0,0,64,64); return new T.CanvasTexture(c); })();
  Object.keys(MOD).forEach(function(k){ try{
    var sc=new T.Scene(); sc.add(new T.HemisphereLight(0xffffff,0x8a8a94,1.0)); var d=new T.DirectionalLight(0xffffff,1.25); d.position.set(3,6,4); d.castShadow=true; d.shadow.mapSize.set(1024,1024); d.shadow.camera.left=-2.4; d.shadow.camera.right=2.4; d.shadow.camera.top=2.4; d.shadow.camera.bottom=-2.4; d.shadow.camera.near=.5; d.shadow.camera.far=16; d.shadow.bias=-.0006; d.shadow.radius=5; sc.add(d);
    var f=new T.DirectionalLight(0xffe3e3,.32); f.position.set(-4,2,1); sc.add(f); var rm=new T.DirectionalLight(0xffd9d9,.62); rm.position.set(-3,3.2,-4.2); sc.add(rm);
    var g=new T.Group(); MOD[k](g); var bx=new T.Box3().setFromObject(g), sz=new T.Vector3(), ct=new T.Vector3(); bx.getSize(sz); bx.getCenter(ct); var s=1.75/Math.max(sz.x,sz.y,sz.z,.01);
    g.scale.setScalar(s); g.position.set(-ct.x*s,-bx.min.y*s,-ct.z*s); g.traverse(function(o){ if(o.isMesh){ o.castShadow=true; o.receiveShadow=true; } }); sc.add(g);
    var gs=new T.Mesh(new T.PlaneGeometry(4.4,4.4),new T.ShadowMaterial({opacity:.2})); gs.rotation.x=-Math.PI/2; gs.position.y=.001; gs.receiveShadow=true; sc.add(gs);
    var sh=new T.Mesh(new T.PlaneGeometry(2.2,2.2),new T.MeshBasicMaterial({map:shTex,transparent:true,depthWrite:false})); sh.rotation.x=-Math.PI/2; sh.position.y=.002; sc.add(sh);
    rd.clear(); rd.render(sc,cam); ICO[k]=rd.domElement.toDataURL("image/png");
    try{ if(d.shadow.map) d.shadow.map.dispose(); }catch(_){} sc.traverse(function(o){ if(o.geometry) o.geometry.dispose(); if(o.material){ (Array.isArray(o.material)?o.material:[o.material]).forEach(function(m){ if(m.map) m.map.dispose(); m.dispose(); }); } });
  }catch(_){} });
  try{ rd.dispose(); if(rd.forceContextLoss) rd.forceContextLoss(); }catch(_){}
}

/* ══════════ « À LA UNE » : vraies photos aériennes de Strasbourg (même imagerie que l'accueil d'origine) ══════════ */
var AER={"_park":[48.5856,7.7502],"duree-dattente-aux-mairies-en-temps-reel":[48.5738,7.7563],"occupation-parkings-temps-reel":[48.5834,7.7458],"_meteo":[48.5818,7.7509],"_air":[48.5925,7.7745],"_cts":[48.5845,7.7446],"velhop_gbfs":[48.5850,7.7349],"viabilite-hivernale-etat-de-traitement-du-reseau-routier":[48.5877,7.7550]};
function aerUrl(lat,lon,z){ z=z||17; var n=Math.pow(2,z), x=Math.floor((lon+180)/360*n), r=lat*Math.PI/180, y=Math.floor((1-Math.log(Math.tan(r)+1/Math.cos(r))/Math.PI)/2*n);
  return "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/"+z+"/"+y+"/"+x; }
function aerials(){ var els=document.querySelectorAll("#sgu .h-uimg[data-aer]"); for(var i=0;i<els.length;i++) (function(el){ if(el.getAttribute("data-ok")) return; var c=AER[el.getAttribute("data-aer")]; if(!c) return;
  var im=new Image(); im.onload=function(){ el.style.backgroundImage="url("+im.src+")"; el.setAttribute("data-ok","1"); el.classList.add("ok"); }; im.src=aerUrl(c[0],c[1],17); })(els[i]); }

/* ══════════ DASHBOARD : toutes les jauges en direct ══════════ */
var DSH={t:null,lt:null,n:0,park:null,pr:null,velo:null,mai:null,showAll:{}};
var PID="occupation-parkings-temps-reel", MID="duree-dattente-aux-mairies-en-temps-reel";
function dRing(){ return '<svg class="d-rg" viewBox="0 0 44 44" aria-hidden="true"><circle class="d-rgt" cx="22" cy="22" r="19"/><circle class="d-rgv" cx="22" cy="22" r="19" style="stroke-dashoffset:119.38"/></svg>'; }
function dTile(k,lab,ic){ return '<button type="button" class="d-t" data-dgo="'+k+'" id="dt-'+k+'"><span class="d-th"><img alt="" data-ic="'+ic+'"><span>'+lab+'</span></span><span class="d-tb">'+dRing()+'<span class="d-tv"><b class="d-n"><span class="u-sk"></span></b><small class="d-u"></small></span></span><span class="d-ts"><span class="u-sk"></span></span></button>'; }
function dashSkel(){
  return '<div class="d-hd"><div><b>Tableau de bord</b><span id="d-upd"><i class="u-dot"></i>Strasbourg · en direct</span></div><button type="button" class="d-rf" data-dgo="refresh" aria-label="Actualiser">'+IC.ref+'</button></div>'+
    '<div class="d-grid">'+dTile("tram","Trams","tram")+dTile("bus","Bus","bus")+dTile("park","Parkings","parking")+dTile("pr","P+R","parking")+dTile("velo","Vélhop","bike")+dTile("mai","Mairies","mairie")+
      dTile("air","Qualité de l'air","leaf")+dTile("wx","Météo","sun")+dTile("traf","Trafic routier","light")+dTile("cts","Info trafic CTS","warn")+'</div>'+
    '<section class="d-sec"><div class="d-sh"><b>Réseau tram en direct</b><em>par ligne</em></div><div class="d-lines" id="d-lines"></div></section>'+
    '<section class="d-sec"><div class="d-sh"><b>Parkings</b><em id="d-park-n"></em></div><div class="d-list" id="d-park"><div class="u-skr"></div><div class="u-skr"></div></div></section>'+
    '<section class="d-sec"><div class="d-sh"><b>Parkings-relais P+R</b><em id="d-pr-n"></em></div><div class="d-list" id="d-pr"><div class="u-skr"></div></div></section>'+
    '<section class="d-sec"><div class="d-sh"><b>Vélhop autour de vous</b><em id="d-velo-n"></em></div><div class="d-list" id="d-velo"><div class="u-skr"></div></div></section>'+
    '<section class="d-sec"><div class="d-sh"><b>Mairies de quartier</b><em id="d-mai-n"></em></div><div class="d-list" id="d-mai"><div class="u-skr"></div></div></section>'+
    '<section class="d-sec"><div class="d-sh"><b>Météo des prochaines heures</b><em>Strasbourg</em></div><div class="d-wx" id="d-wx"><div class="u-skr"></div></div></section>'+
    '<section class="d-sec d-more">'+
      '<button type="button" class="d-go" data-dgo="cl_map"><img alt="" data-ic="map"><span><b>Carte de la ville</b><small>Tram, bus, parkings, services… et « Y aller » depuis chaque lieu</small></span>'+CHEV+'</button></section>';
}
function dSet(k,o){
  var t=$("dt-"+k); if(!t) return; var n=t.querySelector(".d-n"), u=t.querySelector(".d-u"), s=t.querySelector(".d-ts"), rv=t.querySelector(".d-rgv");
  if(o.err){ n.innerHTML='<span class="d-na">—</span>'; u.textContent=""; s.textContent=o.err; t.classList.add("na"); if(rv) rv.style.strokeDashoffset="119.38"; return; }
  t.classList.remove("na"); countTo(n,o.v); u.textContent=o.u||""; s.textContent=o.sub||"";
  if(rv){ var p=Math.max(0,Math.min(1,o.pct==null?0:o.pct)); rv.style.stroke=o.col||"#fff"; requestAnimationFrame(function(){ rv.style.strokeDashoffset=String(119.38*(1-p)); }); }
  t.setAttribute("data-st",o.st||"");
}
function countTo(el,v){
  var txt=String(v), m=/^(\d[\d\s ]*)(.*)$/.exec(txt); if(!m||PR.calm){ el.textContent=txt; return; }
  var to=parseInt(m[1].replace(/\D/g,""),10), from=parseInt((el.getAttribute("data-v")||"0"),10)||0, rest=m[2]; el.setAttribute("data-v",to);
  if(from===to){ el.textContent=fmt(to)+rest; return; } var t0=performance.now(), D=650;
  (function st(now){ var k=Math.min(1,(now-t0)/D), e=1-Math.pow(1-k,3), v2=Math.round(from+(to-from)*e); el.textContent=fmt(v2)+rest; if(k<1) requestAnimationFrame(st); })(t0);
}
function dashOpen(){
  var r=$("d-root"); if(!r) return; if(!r.firstChild){ r.innerHTML=dashSkel(); applyIcons(r); }
  dashLive(); dashLoad();
  clearInterval(DSH.t); DSH.t=setInterval(function(){ if(ui.open&&ui.htab==="dash"&&!document.hidden&&!ui.det&&!ui.item) dashLoad(); },60000);
  clearInterval(DSH.lt); DSH.lt=setInterval(function(){ if(ui.open&&ui.htab==="dash"&&!document.hidden) dashLive(); },2000);
}
function dashStop(){ clearInterval(DSH.t); clearInterval(DSH.lt); }
function dashLive(){
  ["tram","bus"].forEach(function(m){ var c=svcState(m); if(!c||!c.known){ return; } var tot=c.mv+c.wt, tram=m==="tram";
    if(c.mv) dSet(m,{v:c.mv,u:"en route",sub:(c.wt?c.wt+" au départ · ":"")+(tram?(c.lines.length+" ligne"+(c.lines.length>1?"s":"")):(c.lines.length+" ligne"+(c.lines.length>1?"s":""))),pct:tot?c.mv/tot:0,col:"var(--ink)",st:"on"});
    else dSet(m,{v:0,u:"en route",sub:c.first?"Reprise à "+hhm(c.first):"Aucun départ annoncé",pct:0,col:"var(--ink)",st:"off"}); });
  var st=lineStats(), w=$("d-lines"); if(w){ var ms=LC_CACHE.ctsList||[];
    w.innerHTML=LNS.map(function(l){ var c=st[l], col=lineCol(l,"tram"), tot=c.mv+c.wt, pc=tot?Math.round(c.mv/tot*100):0, warn=ms.some(function(x){ return (x.lines||[]).some(function(y){ return String(lineLbl(y)).toUpperCase()===l; }); });
      return '<button type="button" class="d-ln" data-dgo="tram" style="--c:'+col+'"><b class="d-lb">'+l+'</b><span class="d-lm"><b>'+(c.mv?c.mv+" en route":"Aucun en route")+'</b><small>'+(c.wt?c.wt+" au départ":"")+(warn?(c.wt?" · ":"")+"info trafic en cours":"")+'</small></span><span class="d-lbar"><i style="width:'+pc+'%"></i></span>'+(warn?'<em class="d-lw">!</em>':'')+'</button>'; }).join(""); }
}
function dashLoad(){
  var near=(ui.near&&POS)?POS:null, now=new Date(), up=$("d-upd"); if(up) up.innerHTML='<i class="u-dot"></i>Strasbourg · mis à jour à '+("0"+now.getHours()).slice(-2)+":"+("0"+now.getMinutes()).slice(-2);
  var sp=svById(PID); if(sp) records(PID,{limit:100}).then(function(x){ var it=normItems(sp,x,near).filter(function(o){ return o.t; }); DSH.park=it; dashPark(); }).catch(function(){ dSet("park",{err:"Momentanément indisponible"}); $("d-park").innerHTML='<div class="d-e">Parkings momentanément indisponibles.</div>'; });
  prItems(CENTER,near).then(function(it){ DSH.pr=it; dashPr(); }).catch(function(){ dSet("pr",{err:"Momentanément indisponible"}); $("d-pr").innerHTML='<div class="d-e">Parkings-relais momentanément indisponibles.</div>'; });
  gbfsLive("velhop_gbfs").then(function(g){ DSH.velo=(g&&g.st)||[]; dashVelo(near); }).catch(function(){ dSet("velo",{err:"Momentanément indisponible"}); $("d-velo").innerHTML='<div class="d-e">Vélhop momentanément indisponible.</div>'; });
  var sm=svById(MID); if(sm) records(MID,{limit:100}).then(function(x){ DSH.mai=withGeo(sm,normItems(sm,x,near)); return DSH.mai; }).then(function(it){ DSH.mai=it; dashMai(); }).catch(function(){ dSet("mai",{err:"Momentanément indisponible"}); $("d-mai").innerHTML='<div class="d-e">Mairies momentanément indisponibles.</div>'; });
  airq().then(function(a){ var c=a.current||{}, v=Math.round(c.european_aqi||0), k=aqiCat(v); dSet("air",{v:v,u:"indice",sub:k[0]+" · PM2.5 "+fmt(Math.round((c.pm2_5||0)*10)/10)+" µg/m³",pct:Math.min(1,v/100),col:k[1],st:v<=40?"ok":v<=60?"warn":"bad"}); }).catch(function(){ dSet("air",{err:"Momentanément indisponible"}); });
  meteo().then(function(w){ var c=w.current||{}, k=wmo(c.weather_code); dSet("wx",{v:Math.round(c.temperature_2m)+"°",u:k[1],sub:"Ressenti "+Math.round(c.apparent_temperature)+"° · vent "+Math.round(c.wind_speed_10m||0)+" km/h",pct:Math.max(0,Math.min(1,((c.temperature_2m||0)+10)/45)),col:"#FFC531"}); dashWx(w); }).catch(function(){ dSet("wx",{err:"Momentanément indisponible"}); $("d-wx").innerHTML='<div class="d-e">Météo momentanément indisponible.</div>'; });
  var ss=svById("sirac_flux_trafic"); if(ss) records(ss.id,{limit:100,near:CENTER}).then(function(x){ var c={bad:0,warn:0,ok:0,"":0}; (x.r.results||[]).forEach(function(r){ c[siracLv(r)]++; }); var m=c.ok+c.warn+c.bad;
    if(!m){ dSet("traf",{err:"Pas de mesure en ce moment"}); return; } dSet("traf",{v:Math.round(c.ok/m*100)+" %",u:"fluide",sub:c.bad+" saturé"+(c.bad>1?"s":"")+" · "+c.warn+" dense"+(c.warn>1?"s":"")+" · "+m+" tronçons",pct:c.ok/m,col:c.bad/m>.25?"#E5484D":c.bad/m>.1?"#F5A524":"#22B05A",st:c.bad/m>.25?"bad":c.bad/m>.1?"warn":"ok"}); }).catch(function(){ dSet("traf",{err:"Momentanément indisponible"}); });
  ctsMessages().then(function(a){ LC_CACHE.ctsList=a; dSet("cts",{v:a.length,u:a.length>1?"infos":"info",sub:a.length?"Perturbations signalées sur le réseau":"Réseau sans perturbation signalée",pct:a.length?1:0,col:a.length?"#F5A524":"#22B05A",st:a.length?"warn":"ok"}); dashLive(); }).catch(function(){ dSet("cts",{err:"Momentanément indisponible"}); });
}
function semi(p,col){ p=Math.max(0,Math.min(100,Math.round(p))); return '<svg viewBox="0 0 76 41" aria-hidden="true"><path class="d-st" d="M6 38 A32 32 0 0 1 70 38" fill="none" stroke-width="6" stroke-linecap="round" pathLength="100"/>'+(p>0?'<path d="M6 38 A32 32 0 0 1 70 38" fill="none" stroke="'+col+'" stroke-width="6" stroke-linecap="round" pathLength="100" stroke-dasharray="'+p+' 100"/>':'')+'</svg>'; }
function pctCol(p){ return p>=20?"#22B05A":p>=7?"#F5A524":"#E5484D"; }
function gRow(o,key,id,i){
  var ok=o.val!=null&&o.tot>0&&!o.closed, p=ok?o.val/o.tot*100:0, col=o.closed?"#6E6E73":pctCol(p);
  return '<button type="button" class="d-row" style="--i:'+i+'" data-dgo="item" data-svc="'+id+'" data-k="'+esc(key)+'"><span class="d-gg">'+semi(ok?p:0,col)+'<b style="color:'+col+'">'+(ok?Math.round(p)+'<i>%</i>':(o.closed?"—":"?"))+'</b></span>'+
    '<span class="d-rm"><b>'+esc(String(o.t).replace(/^P\+R\s+/,""))+'</b><small>'+(o.closed?"Fermé":(o.val!=null?fmt(o.val)+" "+agr(o.val,"place libre","places libres")+(o.tot?" sur "+fmt(o.tot):""):"Pas de compteur en ce moment"))+'</small></span>'+
    '<span class="d-chip '+(o.closed?"off":(ok&&o.val<=0?"bad":(ok?"on":"off")))+'">'+(o.closed?"Fermé":(ok&&o.val<=0?"Complet":(ok?"Ouvert":"—")))+'</span></button>';
}
function listAll(id,arr,n,rowFn){ var all=DSH.showAll[id], k=all?arr.length:Math.min(n,arr.length); return arr.slice(0,k).map(rowFn).join("")+(arr.length>n?'<button type="button" class="d-all" data-dgo="all" data-k="'+id+'">'+(all?"Voir moins":"Tout afficher ("+arr.length+")")+'</button>':''); }
function sortPark(a){ return a.slice().sort(function(x,y){ var ox=x.val!=null&&x.tot>0&&!x.closed, oy=y.val!=null&&y.tot>0&&!y.closed; if(ox!==oy) return ox?-1:1; return (y.val||0)-(x.val||0); }); }
function dashPark(){
  var it=sortPark(DSH.park||[]), ok=it.filter(function(o){ return o.val!=null&&o.tot>0&&!o.closed; }), fr=0, tt=0; ok.forEach(function(o){ fr+=o.val; tt+=o.tot; });
  dSet("park",ok.length?{v:fr,u:agr(fr,"place libre","places libres"),sub:ok.length+" "+agr(ok.length,"parking ouvert","parkings ouverts")+" · "+Math.round(fr/tt*100)+" % de libre",pct:tt?fr/tt:0,col:pctCol(tt?fr/tt*100:0),st:"ok"}:{err:"Pas de compteur en ce moment"});
  $("d-park-n").textContent=it.length?it.length+" "+agr(it.length,"parking"):""; $("d-park").innerHTML=it.length?listAll("park",it,8,function(o,i){ DSH.idx=DSH.idx||{}; var k="pk"+i; DSH.idx[k]=o; return gRow(o,k,PID,i); }):'<div class="d-e">Aucun parking publié pour le moment.</div>';
}
function dashPr(){
  var it=sortPark(DSH.pr||[]), ok=it.filter(function(o){ return o.val!=null&&o.tot>0&&!o.closed; }), fr=0, tt=0; ok.forEach(function(o){ fr+=o.val; tt+=o.tot; });
  dSet("pr",ok.length?{v:fr,u:agr(fr,"place libre","places libres"),sub:it.length+" P+R · "+Math.round(fr/tt*100)+" % de libre",pct:tt?fr/tt:0,col:pctCol(tt?fr/tt*100:0),st:"ok"}:{err:"Pas de compteur en ce moment"});
  $("d-pr-n").textContent=it.length?it.length+" P+R":""; $("d-pr").innerHTML=it.length?listAll("pr",it,6,function(o,i){ DSH.idx=DSH.idx||{}; var k="pr"+i; DSH.idx[k]=o; return gRow(o,k,"_pr",i); }):'<div class="d-e">Aucun parking-relais publié pour le moment.</div>';
}
function dashVelo(near){
  var st=(DSH.velo||[]).filter(function(z){ return z&&isFinite(z.lat); }), b=0, dk=0, on=0; st.forEach(function(z){ if(z.on){ on++; b+=z.bikes||0; dk+=z.docks||0; } });
  dSet("velo",st.length?{v:b,u:agr(b,"vélo dispo","vélos dispo"),sub:on+" "+agr(on,"station")+" · "+fmt(dk)+" "+agr(dk,"place")+" pour déposer",pct:(b+dk)?b/(b+dk):0,col:"var(--ink)",st:"ok"}:{err:"Momentanément indisponible"});
  var ref=near||refPoint(); st=st.slice().sort(function(x,y){ return distKm(ref,{lat:x.lat,lon:x.lon})-distKm(ref,{lat:y.lat,lon:y.lon}); });
  $("d-velo-n").textContent=st.length?st.length+" "+agr(st.length,"station"):"";
  $("d-velo").innerHTML=st.length?listAll("velo",st,6,function(z,i){ DSH.idx=DSH.idx||{}; var k="vl"+i; DSH.idx[k]={g:{lat:z.lat,lon:z.lon},t:z.name}; var tot=(z.bikes||0)+(z.docks||0), p=tot?(z.bikes||0)/tot*100:0;
      return '<button type="button" class="d-row" style="--i:'+i+'" data-dgo="item" data-svc="velhop_gbfs" data-k="'+k+'"><span class="d-big'+(!z.on?" off":(z.bikes?"":" bad"))+'">'+(z.on?(z.bikes||0):"—")+'<small>vélos</small></span><span class="d-rm"><b>'+esc(tc(z.name||"Station"))+'</b><small>'+(z.on?fmt(z.docks||0)+" "+agr(z.docks||0,"place")+" pour déposer":"Station hors service")+" · "+dtxt(distKm(ref,{lat:z.lat,lon:z.lon}))+'</small><span class="d-bar"><i style="width:'+Math.round(p)+'%"></i></span></span></button>'; }):'<div class="d-e">Aucune station publiée pour le moment.</div>';
}
function dashMai(){
  var it=(DSH.mai||[]).slice().sort(function(a,b){ var A=a.val==null?(a.closed?2e9:1e9):a.val, B=b.val==null?(b.closed?2e9:1e9):b.val; return A-B; }), op=it.filter(function(o){ return o.val!=null||o.stat==="Ouvert"; }), mn=null;
  it.forEach(function(o){ if(o.val!=null&&(mn==null||o.val<mn)) mn=o.val; });
  dSet("mai",it.length?{v:op.length+"/"+it.length,u:"ouvertes",sub:mn!=null?"Attente dès "+Math.round(mn)+" min":"Toutes fermées en ce moment",pct:it.length?op.length/it.length:0,col:"var(--ink)",st:op.length?"ok":"off"}:{err:"Momentanément indisponible"});
  $("d-mai-n").textContent=it.length?it.length+" "+agr(it.length,"mairie"):"";
  $("d-mai").innerHTML=it.length?listAll("mai",it,5,function(o,i){ DSH.idx=DSH.idx||{}; var k="mi"+i; DSH.idx[k]=o; var open=o.val!=null||o.stat==="Ouvert";
      return '<button type="button" class="d-row" style="--i:'+i+'" data-dgo="item" data-svc="'+MID+'" data-k="'+k+'"><span class="d-big'+(open?"":" off")+'">'+(o.val!=null?Math.round(o.val):"—")+'<small>'+(o.val!=null?"min":"")+'</small></span><span class="d-rm"><b>'+esc(o.t)+'</b><small>'+esc(o.stat||(open?"Ouverte":"Fermée"))+'</small></span><span class="d-chip '+(open?"on":"off")+'">'+(open?"Ouverte":"Fermée")+'</span></button>'; }):'<div class="d-e">Aucune mairie publiée pour le moment.</div>';
}
function dashWx(w){
  var h=w.hourly||{}, tm=h.time||[], now=Date.now(), out=[]; for(var i=0;i<tm.length&&out.length<10;i++){ var t=new Date(tm[i]).getTime(); if(t<now-3600000) continue; var k=wmo((h.weather_code||[])[i]);
    out.push('<div class="d-h"><small>'+(out.length?("0"+new Date(t).getHours()).slice(-2)+" h":"Maint.")+'</small><span>'+k[0]+'</span><b>'+Math.round((h.temperature_2m||[])[i])+'°</b><em>'+((h.precipitation_probability||[])[i]!=null?(h.precipitation_probability[i]+" %"):"")+'</em></div>'); }
  $("d-wx").innerHTML=out.length?out.join(""):'<div class="d-e">Prévisions momentanément indisponibles.</div>';
}
function dashClicks(e){
  var b=e.target.closest("[data-dgo]"); if(!b) return; var g=b.getAttribute("data-dgo"); haptic();
  if(g==="refresh"){ dashLoad(); dashLive(); toast("Tableau de bord actualisé"); return; }
  if(g==="all"){ var k=b.getAttribute("data-k"); DSH.showAll[k]=!DSH.showAll[k]; if(k==="park") dashPark(); else if(k==="pr") dashPr(); else if(k==="velo") dashVelo((ui.near&&POS)?POS:null); else if(k==="mai") dashMai(); return; }
  if(/^cl_/.test(g)){ classicGo(g.slice(3)); return; }
  if(g==="item"){ var o=(DSH.idx||{})[b.getAttribute("data-k")], svc=b.getAttribute("data-svc"); if(!o||!o.g){ if(svc==="_pr") openLayerSolo("_pr"); else openDet(svc); return; }
    if(svc==="_pr"){ openLayerSolo("_pr"); return; } openDet(svc,{focus:{lat:o.g.lat,lon:o.g.lon}}); return; }
  var map={tram:function(){ openDet("_carte",{direct:true}); setTimeout(function(){ try{ if(ui.det) fitVeh("tram"); }catch(_){} },900); },bus:function(){ openDet("_carte",{direct:true}); setTimeout(function(){ try{ if(ui.det) fitVeh("bus"); }catch(_){} },900); },
    park:function(){ openDet(PID); },pr:function(){ openLayerSolo("_pr"); },velo:function(){ openDet("velhop_gbfs"); },mai:function(){ openDet(MID); },air:function(){ openDet("_air"); },wx:function(){ openDet("_meteo"); },traf:function(){ openDet("sirac_flux_trafic"); },cts:function(){ openDet("_cts"); }};
  if(map[g]) map[g]();
}

/* ══════════ FAVORIS (onglet de l'accueil) ══════════ */
function favPane(){
  var w=$("f-root"); if(!w) return; var fs=PR.favS.map(svById).filter(Boolean), fp=PR.favP;
  w.innerHTML=(!fs.length&&!fp.length)?'<div class="c-empty"><img alt="" data-ic="star" class="c-ic"><b>Retrouvez ici vos lieux et services préférés</b><p>Touchez l\'étoile sur une mairie, un arrêt, un parking ou un service : son attente, ses places ou ses prochains passages s\'afficheront ici en direct.</p></div>':
    '<div class="f-hd"><b>Mes favoris</b><button type="button" class="u-pgl" data-go="edit">'+(ui.favEdit?"Terminer":"Modifier")+'</button></div>'+
    (fp.length?'<div class="h-sh h-sh2"><span>Mes lieux</span><em>'+fp.length+'</em></div>'+fp.map(function(p,i){ return favPlaceRow(p,i); }).join(""):"")+
    (fs.length?'<div class="h-sh h-sh2"><span>Mes services</span><em>'+fs.length+'</em></div>'+fs.map(function(s,i){ return hrow(s,i); }).join(""):"");
  w.classList.toggle("edit",!!ui.favEdit); fp.forEach(function(p){ favLive(p); }); fs.forEach(function(s){ paintSum(s); }); applyIcons(w);
}
function favPaneClicks(e){
  var g=e.target.closest("[data-go]"); if(g&&g.getAttribute("data-go")==="edit"){ ui.favEdit=!ui.favEdit; favPane(); return; }
  var fp=e.target.closest("[data-fp]"); if(fp){ var k=fp.getAttribute("data-fp"); if(ui.favEdit){ PR.favP=PR.favP.filter(function(x){ return x.k!==k; }); savePrefs(); favPane(); return; } openFavPlace(k); return; }
  var c2=e.target.closest("[data-id]"); if(c2){ var id=c2.getAttribute("data-id"); if(ui.favEdit){ toggleFavS(id); favPane(); return; } openDet(id); }
}


/* ══════════ v13 · MODE STATIONNEMENT SUR VOIRIE (zones, tarifs, durée max, gratuit maintenant ?) ══════════
   Données : jeu officiel « Zones de stationnement payant » (data.strasbourg.eu, lu en direct : périmètres + couleur + grille tarifaire + n° de zone résidente).
   Règles horaires reprises de la fiche officielle du jeu : payant du lundi au samedi 9 h – 19 h, gratuit dimanches et jours fériés.
   Aucune donnée inventée : si le service ne répond pas, on l'affiche ; aucune place libre « estimée » sur voirie. */
var PK={on:false,map:null,lay:null,feat:[],sel:null,dur:0,me:null,meMk:null,loaded:null};
var PKC={rouge:["Rouge","#e5484d","#fde2e3"],orange:["Orange","#f59e0b","#fdebc8"],vert:["Verte","#22c55e","#d9f7e3"],jaune:["Jaune","#eab308","#fdf3c4"],bleu:["Bleue","#3b82f6","#dbeafe"],violet:["Violette","#8b5cf6","#ede9fe"]};
var PKURL="https://data.strasbourg.eu/api/explore/v2.1/catalog/datasets/stationnement-payant/records?limit=100&select=id_zone_visiteur,couleur,tarif,numero_zone_resident,geo_shape";
function pkCol(c){ return PKC[String(c||"").toLowerCase()]||[String(c||"Zone"),"#64748b","#e2e8f0"]; }
/* « 1h = 3.5€ / 2h = 8€ / 2h15 = 10€ … » → paliers {min, prix, lib} */
function pkTiers(t){ return String(t||"").split("/").map(function(p){ var m=/(\d+)\s*h\s*(\d{1,2})?\s*=\s*([\d.,]+)/i.exec(p); if(!m) return null;
  var mn=(+m[1])*60+(m[2]?+m[2]:0); return {min:mn,prix:parseFloat(m[3].replace(",",".")),lib:m[1]+" h"+(m[2]?" "+m[2]:"")}; }).filter(Boolean).sort(function(a,b){ return a.min-b.min; }); }
function pkClock(mn){ var h=Math.floor(mn/60)%24, m=mn%60; return h+" h "+(m<10?"0":"")+m; }
function pkEur(v){ return (Math.round(v*100)/100).toLocaleString("fr-FR",{minimumFractionDigits:v%1?2:0,maximumFractionDigits:2})+" €"; }
function pkHM(mn){ var h=Math.floor(mn/60), m=mn%60; return h+" h"+(m?" "+(m<10?"0":"")+m:""); }
/* jours fériés nationaux (calculés) + Vendredi saint / 26 décembre (droit local Alsace-Moselle, à confirmer sur place) */
function pkEaster(y){ var a=y%19,b=Math.floor(y/100),c=y%100,d=Math.floor(b/4),e=b%4,f=Math.floor((b+8)/25),g=Math.floor((b-f+1)/3),h=(19*a+b-d-g+15)%30,i=Math.floor(c/4),k=c%4,l=(32+2*e+2*i-h-k)%7,m=Math.floor((a+11*h+22*l)/451),mo=Math.floor((h+l-7*m+114)/31),da=(h+l-7*m+114)%31+1; return new Date(y,mo-1,da); }
function pkKey(d){ return d.getFullYear()+"-"+(d.getMonth()+1)+"-"+d.getDate(); }
function pkHol(d){ var y=d.getFullYear(), e=pkEaster(y), add=function(n){ var x=new Date(e); x.setDate(x.getDate()+n); return pkKey(x); };
  var nat={}; [y+"-1-1",y+"-5-1",y+"-5-8",y+"-7-14",y+"-8-15",y+"-11-1",y+"-11-11",y+"-12-25",add(1),add(39),add(50)].forEach(function(k){ nat[k]=1; });
  var loc={}; loc[add(-2)]="Vendredi saint"; loc[y+"-12-26"]="Saint-Étienne (26 décembre)";
  var k=pkKey(d); return nat[k]?"nat":(loc[k]?loc[k]:null); }
/* heure de Strasbourg (quel que soit le fuseau du téléphone) */
function pkNow(){ try{ var s=new Date().toLocaleString("en-US",{timeZone:"Europe/Paris"}); return new Date(s); }catch(_){ return new Date(); } }
var PKJ=["dimanche","lundi","mardi","mercredi","jeudi","vendredi","samedi"];
/* prochaine reprise du payant : premier jour ouvré (lun–sam, hors férié national) à 9 h */
function pkNextPaid(n){ var d=new Date(n.getFullYear(),n.getMonth(),n.getDate()), mn=n.getHours()*60+n.getMinutes();
  for(var i=0;i<10;i++){ if(i>0) d.setDate(d.getDate()+1); var h=pkHol(d), dw=d.getDay();
    if(dw!==0&&h!=="nat"&&(i>0||mn<540)) return {d:new Date(d),i:i,loc:h&&h!=="nat"?h:null}; } return null; }
function pkUntil(n){ var x=pkNextPaid(n); if(!x) return {lbl:"",loc:null}; var lbl=x.i===0?"9 h":(x.i===1?"demain 9 h":PKJ[x.d.getDay()]+" 9 h"); return {lbl:lbl,loc:x.loc}; }
function pkStatus(){ var n=pkNow(), dw=n.getDay(), mn=n.getHours()*60+n.getMinutes(), hol=pkHol(n);
  var free=hol==="nat"||dw===0||mn<540||mn>=1140;
  if(free){ var u=pkUntil(n), why=hol==="nat"?"Jour férié : stationnement gratuit sur voirie":(dw===0?"Le dimanche, le stationnement est gratuit":"Payant du lundi au samedi de 9 h à 19 h");
    return {pay:false,until:u.lbl,t:"Gratuit jusqu'à "+u.lbl,s:u.loc?u.loc+" : jour férié en Alsace-Moselle, vérifiez sur l'horodateur":why,warn:!!u.loc}; }
  var note=hol?hol+" : jour férié en Alsace-Moselle, vérifiez sur l'horodateur":"";
  return {pay:true,t:"Payant jusqu'à 19 h",s:note||"Gratuit à partir de 19 h, le dimanche et les jours fériés",warn:!!hol,left:1140-mn}; }
function pkInRing(pt,ring){ var x=pt[0],y=pt[1],ins=false; for(var i=0,j=ring.length-1;i<ring.length;j=i++){ var xi=ring[i][0],yi=ring[i][1],xj=ring[j][0],yj=ring[j][1];
  if(((yi>y)!==(yj>y))&&(x<(xj-xi)*(y-yi)/((yj-yi)||1e-12)+xi)) ins=!ins; } return ins; }
function pkInGeom(pt,g){ if(!g) return false; if(g.type==="Feature") g=g.geometry; if(!g) return false;
  var P=g.type==="Polygon"?[g.coordinates]:(g.type==="MultiPolygon"?g.coordinates:[]);
  for(var i=0;i<P.length;i++){ if(pkInRing(pt,P[i][0])){ var hole=false; for(var h=1;h<P[i].length;h++) if(pkInRing(pt,P[i][h])) hole=true; if(!hole) return true; } } return false; }
function pkLoad(){
  if(PK.loaded) return PK.loaded;
  PK.loaded=getJSON(PKURL,15000).then(function(r){ var l=(r&&r.results)||[]; if(!l.length) throw new Error("Aucune zone reçue");
    PK.feat=l.filter(function(x){ return x.geo_shape; }).map(function(x){ return {id:x.id_zone_visiteur,col:String(x.couleur||"").toLowerCase(),tarif:x.tarif,tiers:pkTiers(x.tarif),zr:x.numero_zone_resident,shape:x.geo_shape}; });
    try{ localStorage.setItem("sg_pk_cache",JSON.stringify({t:Date.now(),f:PK.feat})); }catch(_){}
    return PK.feat; })
  .catch(function(e){ PK.loaded=null; var c=null; try{ c=JSON.parse(localStorage.getItem("sg_pk_cache")||"null"); }catch(_){}
    if(c&&c.f&&c.f.length){ PK.feat=c.f; PK.stale=true; return PK.feat; } throw e; });
  return PK.loaded; }
/* résumé pour l'accueil */
/* paiement : applis agréées par la Ville (EasyPark, Indigo Neo) - lien vers la fiche officielle de l'appli selon le téléphone (bouton « Ouvrir » si déjà installée) */
var PKPAY={ep:{n:"EasyPark",and:"https://play.google.com/store/apps/details?id=net.easypark.android",ios:"https://apps.apple.com/fr/app/easypark/id449594317",web:"https://www.easypark.com/fr-fr"},
           in:{n:"Indigo Neo",and:"https://play.google.com/store/apps/details?id=com.opngo.live",ios:"https://apps.apple.com/fr/app/id1109398417",web:"https://www.indigoneo.fr/"}};
function pkOS(){ var u=navigator.userAgent||""; if(/android/i.test(u)) return "and"; if(/iphone|ipad|ipod/i.test(u)||(/Macintosh/.test(u)&&navigator.maxTouchPoints>1)) return "ios"; return "web"; }
function pkPayBtn(k){ var a=PKPAY[k], os=pkOS(); return '<a class="sgp-btn" href="'+a[os]+'" target="_blank" rel="noopener"><span>Payer avec</span><b>'+a.n+'</b></a>'; }
function pkSummary(){ var s=pkStatus(); return Promise.resolve(s.t+(s.pay?" · zones rouge, orange, verte":"")); }

function pkOpen(){
  var o=$("sgp"); if(!o){ o=document.createElement("div"); o.id="sgp"; o.setAttribute("role","dialog"); o.setAttribute("aria-label","Se garer dans la rue : zones et tarifs");
    o.innerHTML='<div id="sgp-map"></div>'+
      '<div class="sgp-top"><button type="button" class="sgp-rb" id="sgp-back" aria-label="Retour">'+IC.back+'</button>'+
      '<div class="sgp-ttl"><b>Se garer dans la rue</b><span id="sgp-st"></span></div>'+
      '<button type="button" class="sgp-rb" id="sgp-me" aria-label="Me localiser"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2 4.5 20.3l.7.7L12 18l6.8 3 .7-.7z"/></svg></button></div>'+
      '<div class="sgp-leg" id="sgp-leg"></div>'+
      '<div class="sgp-card" id="sgp-card"></div>';
    document.body.appendChild(o);
    $("sgp-back").onclick=function(){ pkClose(); };
    $("sgp-me").onclick=function(){ haptic(); pkLocate(true); };
    o.addEventListener("click",function(e){ var b=e.target.closest("[data-pkd]"); if(b){ haptic(); PK.dur=+b.getAttribute("data-pkd"); pkCard(); return; }
      var a=e.target.closest("[data-pka]"); if(!a) return; var k=a.getAttribute("data-pka");
      if(k==="close"){ PK.sel=null; pkStyle(); pkCard(); }
      else if(k==="parkings"){ pkClose(); setTimeout(function(){ openDet("occupation-parkings-temps-reel"); },120); }
      else if(k==="retry"){ PK.loaded=null; pkDraw(); }
      else if(k==="me"){ pkLocate(true); } });
  }
  PK.on=true; o.classList.add("on"); document.documentElement.classList.add("sgp-open");
  try{ history.pushState({sgp:1},""); }catch(_){}
  var st=pkStatus(); $("sgp-st").textContent=st.t; $("sgp-st").className=st.pay?"pay":"free";
  setTimeout(function(){ pkMap(); pkDraw(); },30);
}
function pkClose(){ if(!PK.on) return; PK.on=false; var o=$("sgp"); if(o) o.classList.remove("on"); document.documentElement.classList.remove("sgp-open"); }
function pkIsOpen(){ return PK.on; }
function pkMap(){
  if(PK.map){ PK.map.invalidateSize(); return; }
  PK.map=L.map($("sgp-map"),{zoomControl:false,attributionControl:false,maxZoom:19,zoomSnap:.25}).setView([48.5835,7.7480],13.4);
  L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}",{maxZoom:19}).addTo(PK.map);
  PK.lay=L.layerGroup().addTo(PK.map);
  PK.map.on("click",function(ev){ var pt=[ev.latlng.lng,ev.latlng.lat], hit=null; PK.feat.forEach(function(f){ if(!hit&&pkInGeom(pt,f.shape)) hit=f; });
    if(hit) pkSelect(hit,false); else { PK.sel=null; pkStyle(); pkCard("out"); } });
}
function pkDraw(){
  pkCard("load");
  pkLoad().then(function(){
    PK.lay.clearLayers(); PK.feat.forEach(function(f){ var c=pkCol(f.col);
      f.gj=L.geoJSON(f.shape,{style:{color:c[1],weight:1.6,opacity:.95,fillColor:c[1],fillOpacity:.26},interactive:false}).addTo(PK.lay); });
    try{ var b=L.featureGroup(PK.feat.map(function(f){ return f.gj; })).getBounds(); if(b.isValid()) PK.map.fitBounds(b,{paddingTopLeft:[16,120],paddingBottomRight:[16,260]}); }catch(_){}
    var seen={}, leg=PK.feat.filter(function(f){ if(seen[f.col]) return false; seen[f.col]=1; return true; }).sort(function(a,b){ return (a.tiers.length?a.tiers[a.tiers.length-1].min:0)-(b.tiers.length?b.tiers[b.tiers.length-1].min:0); });
    $("sgp-leg").innerHTML=leg.map(function(f){ var c=pkCol(f.col), mx=f.tiers.length?f.tiers[f.tiers.length-1].min:0; return '<span><i style="background:'+c[1]+'"></i>'+c[0]+(mx?' · '+pkHM(mx)+' max':'')+'</span>'; }).join("");
    pkCard(); pkLocate(false);
  }).catch(function(e){ pkCard("err",e&&e.message); });
}
function pkStyle(){ PK.feat.forEach(function(f){ if(!f.gj) return; var c=pkCol(f.col), on=PK.sel===f;
  f.gj.setStyle({color:on?"#0b0b0c":c[1],weight:on?3.2:1.6,opacity:on?1:.95,fillColor:c[1],fillOpacity:on?.42:(PK.sel?.14:.26)}); if(on) f.gj.bringToFront(); }); }
function pkSelect(f,fit){ PK.sel=f; var mx=f.tiers.length?f.tiers[f.tiers.length-1].min:0; if(!PK.dur||!f.tiers.some(function(t){ return t.min===PK.dur; })) PK.dur=f.tiers.length?f.tiers[0].min:0;
  pkStyle(); pkCard(); haptic(); if(fit&&f.gj){ try{ PK.map.fitBounds(f.gj.getBounds(),{paddingTopLeft:[20,120],paddingBottomRight:[20,380],maxZoom:16}); }catch(_){} } }
function pkLocate(ask){ locate(ask).then(function(p){ if(!p||!PK.map) { if(ask) toast("Localisation indisponible"); return; }
  PK.me=p; if(PK.meMk) PK.meMk.remove(); PK.meMk=L.marker([p.lat,p.lon],{icon:L.divIcon({className:"u-dv",iconSize:[18,18],iconAnchor:[9,9],html:'<div class="u-me"></div>'}),interactive:false,zIndexOffset:2000}).addTo(PK.map);
  var hit=null; PK.feat.forEach(function(f){ if(!hit&&pkInGeom([p.lon,p.lat],f.shape)) hit=f; });
  if(hit){ PK.here=hit; pkSelect(hit,false); PK.map.setView([p.lat,p.lon],Math.max(PK.map.getZoom(),15.5)); }
  else { PK.here=null; if(ask){ PK.map.setView([p.lat,p.lon],15); pkCard("outme"); } } }); }
function pkCard(mode,msg){ var c=$("sgp-card"); if(!c) return; var st=pkStatus();
  var stLine='<div class="sgp-now '+(st.pay?"pay":"free")+(st.warn?" warn":"")+'"><b>'+esc(st.t)+'</b><span>'+esc(st.s)+'</span></div>';
  if(mode==="load"){ c.innerHTML='<div class="sgp-h"><b>Chargement des zones…</b></div><span class="u-sk" style="width:70%;height:14px;margin-top:10px"></span>'; return; }
  if(mode==="err"){ c.innerHTML='<div class="sgp-h"><b>Zones indisponibles pour le moment</b></div><p class="sgp-p">'+esc(msg||"Le service ne répond pas.")+'</p><button type="button" class="sgp-btn" data-pka="retry">Réessayer</button>'; return; }
  var f=PK.sel;
  if(!f){ c.innerHTML=stLine+'<div class="sgp-h"><b>'+(mode==="out"?"Hors zone payante":(mode==="outme"?"Vous êtes hors zone payante":"Où voulez-vous vous garer ?"))+'</b></div>'+
      '<p class="sgp-p">'+(mode==="out"||mode==="outme"?"Pas de zone payante à cet endroit : vérifiez tout de même la signalisation (zone bleue, livraisons, stationnement interdit).":"Touchez une zone colorée sur la carte pour voir sa durée maximale et son tarif.")+'</p>'+
      '<div class="sgp-acts"><button type="button" class="sgp-btn ghost" data-pka="me">Ma position</button><button type="button" class="sgp-btn ghost" data-pka="parkings">Parkings · places libres</button></div>'+(PK.stale?'<p class="sgp-note">Zones affichées depuis la dernière consultation (service momentanément indisponible).</p>':''); return; }
  var col=pkCol(f.col), mx=f.tiers.length?f.tiers[f.tiers.length-1]:null, cur=f.tiers.filter(function(t){ return t.min===PK.dur; })[0]||f.tiers[0];
  var fin="";
  if(cur&&st.pay){ var n=pkNow(), mn=n.getHours()*60+n.getMinutes(), end=mn+cur.min; fin=end>1140?"gratuit dès 19 h":"jusqu'à "+pkClock(end); }
  c.innerHTML='<button type="button" class="sgp-x" data-pka="close" aria-label="Fermer">×</button>'+
    '<div class="sgp-h"><i style="background:'+col[1]+'"></i><div><b>Stationnement visiteurs</b><span>'+(f.zr!=null?"Zone résidente "+esc(f.zr)+" · ":"Zone ")+esc(col[0])+(PK.here===f?" · vous êtes ici":"")+'</span></div></div>'+
    stLine+
    (mx?'<div class="sgp-max"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 2h12M6 22h12M7 2c0 6 10 6 10 10S7 16 7 22M17 2c0 6-10 6-10 10s10 4 10 10"/></svg><b>'+pkHM(mx.min)+' maximum</b></div>':'')+
    (f.tiers.length?'<div class="sgp-sec">Combien de temps ?</div><div class="sgp-durs">'+f.tiers.map(function(t){ return '<button type="button" data-pkd="'+t.min+'" class="'+(cur&&t.min===cur.min?"on":"")+'"><b>'+t.lib+'</b><span>'+pkEur(t.prix)+'</span></button>'; }).join("")+'</div>'+
      (cur?(st.pay?'<div class="sgp-price"><b>'+pkEur(cur.prix)+'</b><span>pour '+cur.lib+(fin?' · '+esc(fin):'')+'</span></div>':
        '<div class="sgp-price free"><s>'+pkEur(cur.prix)+'</s><b>Gratuit maintenant</b><span>jusqu\'à '+esc(st.until)+(st.warn?' (à vérifier)':'')+'</span></div>'):''):'<p class="sgp-p">'+esc(f.tarif||"Tarif indiqué sur l'horodateur")+'</p>')+
    '<div class="sgp-info"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm1 15h-2v-6h2zm0-8h-2V7h2z"/></svg><span>Forfait post-stationnement (FPS) : 35 € si le stationnement n\'est pas payé (17 € s\'il est réglé dans le délai indiqué sur l\'avis). Un ticket n\'est valable que dans la zone de sa couleur.</span></div>'+
    '<div class="sgp-sec">Payer son stationnement</div>'+
    '<div class="sgp-pay">'+pkPayBtn("ep")+pkPayBtn("in")+'</div>'+
    '<p class="sgp-note">Dans l\'appli, choisissez Strasbourg puis la zone '+esc(col[0].toLowerCase())+'. Ou à l\'horodateur, avec votre plaque d\'immatriculation.</p>'+
    '<button type="button" class="sgp-btn ghost wide" data-pka="parkings">Plutôt un parking couvert ? Places libres en direct</button>';
}

/* v15 · bouton « Se déconnecter » en haut à droite de l'accueil : 2 touches (confirmation), même déconnexion que dans les Réglages */
document.addEventListener("click",function(e){ var b=e.target&&e.target.closest&&e.target.closest("#u-logout"); if(!b) return; e.preventDefault(); haptic();
  if(!b.classList.contains("arm")){ b.classList.add("arm"); toast("Touchez encore pour vous déconnecter"); clearTimeout(b._t); b._t=setTimeout(function(){ b.classList.remove("arm"); },4000); return; }
  b.classList.remove("arm"); try{ window.SGLogout&&window.SGLogout(); }catch(_){} });

function bind(){
  var b=$("sgu-open"), n=$("sgu-n"); if(n) n.textContent=SV.length;
  if(b) b.addEventListener("click",function(e){ e.preventDefault(); e.stopPropagation(); open(); });
  document.addEventListener("visibilitychange",function(){ if(!document.hidden&&ui.open){ ui.cyc=Date.now(); } });
  mainWatch();
}
window.SGU={light:function(){ PR.theme="light"; savePrefs(); applyPrefs(); },open:open,close:function(){ close(true); },carte:function(){ if(!ui.open) open(); openDet("_carte",{direct:true}); },openService:function(id){ open(); openDet(id); },tab:function(t){ setHomeTab(t); },
  /* diagnostic (lecture seule) */ _map:function(){ return ui.map; },_tsrc:function(){ var T=tramLinesNow(); return T.src+" · "+T.lines.length+" tracés"; }};
if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",bind); else bind();
})();
