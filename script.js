// =========================================================================
// ✅ 画像のURLは設定済みです。シングルクォーテーション(')を消さないでください！
// =========================================================================
const IMAGE_URL = 'https://i.imgur.com/qL7BKh7.jpeg'; 
// =========================================================================

// ---------------------------------
// 秘宝（旧AED）の場所データ (架空座標)
// ---------------------------------
const questItems = [
  {id: 1, name: "古代の結界石 (要塞入口)", lat: 750, lng: 180, 
   rpg_hint: "『**鋼の要塞（Ironforge Hold）**の、**人々を迎え入れる正門**。負傷者が運び込まれる場所のすぐ傍。』"},
  {id: 2, name: "オークヘブンの酒器 (宿屋)", lat: 820, lng: 450, 
   rpg_hint: "『**樫の村（OakHaven）**の**人々の集う広場**。**旅の者をもてなす宿**の、賑やかな談話室の入り口。』"},
  {id: 3, name: "砂漠の賢者の知恵 (交易所)", lat: 300, lng: 850, 
   rpg_hint: "『**灼熱の砂漠**の**巨大な貿易港**。**各地へ向かうキャラバン**が集結する**門番の小屋**の陰。』"},
  {id: 4, name: "嘆きの海の羅針盤 (監視塔)", lat: 600, lng: 750, 
   rpg_hint: "『**嘆きの海**を見下ろす**巨大な灯台**の近く。**水浴び場**の**監視塔**の足元にある。』"},
  {id: 5, name: "森の囁き (休息所)", lat: 350, lng: 450, 
   rpg_hint: "『**囁きの森**の**中心にある休息所**。**旅人を導く案内板**の、裏側の棚に隠されている。』"}
];

const startLocation = [500, 500]; 
const maxBoundsValue = 1000;
const bounds = [[0, 0], [maxBoundsValue, maxBoundsValue]]; 
const maxDistance = 100; 
let currentPos = L.latLng(startLocation);
let currentMarker;
let stampCount = 0;

// マップの初期化
let map = L.map('map', {
    crs: L.CRS.Simple,
    minZoom: -2, 
    maxZoom: 3  
}).setView(startLocation, 0); 

// 画像オーバーレイと境界設定
L.imageOverlay(IMAGE_URL, bounds).addTo(map);
map.setMaxBounds(bounds); 
map.fitBounds(bounds);

// ---------------------------------
// 勇者（現在地）のマーカー設定
// ---------------------------------
function updateHeroPosition(lat, lng) {
    const newPos = L.latLng(lat, lng);
    
    if (!currentMarker) {
        createCurrentMarker(newPos);
    } else {
        // 既存マーカーの位置をスムーズに更新し、地図を追従させる
        currentMarker.setLatLng(newPos);
        map.panTo(newPos, { duration: 1.5 }); 
    }
    
    currentPos = newPos;
    updateDistances();
}

function createCurrentMarker(pos) {
    const iconHTML = `<div class="current-icon-wrapper"><div class="current-icon-circle"></div></div>`;
    currentMarker = L.marker(pos, {
        icon:L.divIcon({className:'', html:iconHTML, iconSize:[40,40]})
    }).addTo(map);
    currentPos = pos;
    updateDistances();
}

createCurrentMarker(currentPos); 

// クエストアイテムのマーカー設定
questItems.forEach(loc => {
  const saved = localStorage.getItem('stamp-' + loc.id) === 'true';
  const iconHtml = `<div class="quest-icon ${saved ? 'quest-icon-collected' : ''}">Q${loc.id}</div>`; 
  
  const marker = L.marker([loc.lat, loc.lng], {
    icon: L.divIcon({className:'', html: iconHtml, iconSize:[36,36], iconAnchor:[18,36]})
  }).addTo(map);

  const popup = L.popup().setContent(`
    <b>【${loc.name}】</b><br>
    ${loc.rpg_hint.replace(/<\/?b>/g, '')}
    <p style="margin-top: 10px; font-weight: bold;">近くにいると入手できる！</p>
    <button id="btn-${loc.id}" ${saved ? 'disabled' : ''}>${saved ? '入手済み' : '秘宝を入手'}</button>
  `);
  marker.bindPopup(popup);
});

// ---------------------------------
// ✅ 代替移動シミュレーション（GPSの代わりにボタンクリックで移動）
// ---------------------------------
document.getElementById('debug-move').addEventListener('click', () => {
    const uncollectedItem = questItems.find(item => localStorage.getItem('stamp-' + item.id) !== 'true');
    if (!uncollectedItem) return; 

    const targetPos = L.latLng(uncollectedItem.lat, uncollectedItem.lng);
    const factor = 0.05; // 目的地の方向に進む割合
    const randomFactor = 50; // ランダムなブレ幅
    
    // 目的地に向かって少しランダムに移動した新しい座標を計算
    const newLat = currentPos.lat + (targetPos.lat - currentPos.lat) * factor + (Math.random() * randomFactor - randomFactor / 2);
    const newLng = currentPos.lng + (targetPos.lng - currentPos.lng) * factor + (Math.random() * randomFactor - randomFactor / 2);
    
    // 境界内に収める
    const clampedLat = Math.min(maxBoundsValue, Math.max(0, newLat));
    const clampedLng = Math.min(maxBoundsValue, Math.max(0, newLng));

    updateHeroPosition(clampedLat, clampedLng);
});

// ---------------------------------
// メインのロジック関数
// ---------------------------------
function updateDistances() {
  const list = document.getElementById('distance-list');
  list.innerHTML = '';
  questItems.forEach(loc => {
    const saved = localStorage.getItem('stamp-' + loc.id) === 'true';
    const locPos = L.latLng(loc.lat, loc.lng);
    const distance = Math.round(currentPos.distanceTo(locPos)); 
    let distanceText = saved ? '***【発見済み】***' : `（約 ${distance} 単位）`;
    const li = document.createElement('li');
    li.innerHTML = `<b style="color:gold;">[${loc.name}]</b> ${distanceText}<p>${loc.rpg_hint}</p>`;
    li.addEventListener('click', () => {
      map.setView([loc.lat, loc.lng], 2); 
      document.getElementById('hint-modal').style.display='none';
    });
    list.appendChild(li);
    const btn = document.getElementById('btn-' + loc.id);
    if(btn && !saved) {
      btn.disabled = distance > maxDistance;
      if(distance <= maxDistance) btn.onclick = () => collectStamp(loc.id, btn, loc.name);
    }
  });
}

function collectStamp(id, button, name) {
  const key = 'stamp-' + id;
  if(localStorage.getItem(key) !== 'true') {
    localStorage.setItem(key,'true');
    stampCount++;
    button.innerText = '入手済み';
    button.disabled = true;

    const loc = questItems.find(x=>x.id===id);
    L.marker([loc.lat, loc.lng], {
      icon: L.divIcon({className:'', html:`<div class="quest-icon quest-icon-collected glow">Q${id}</div>`, iconSize:[36,36], iconAnchor:[18,36]})
    }).addTo(map).bindPopup(`<b>【${name}】</b><br>入手済み`).openPopup();

    updateProgress();
    updateDistances();
    if(stampCount === questItems.length) showCompletionModal();
  }
}

function updateProgress() {
  let collected = 0;
  questItems.forEach(item => {
    if (localStorage.getItem('stamp-' + item.id) === 'true') {
      collected++;
    }
  });
  stampCount = collected;

  const total = questItems.length;
  const percent = Math.round((stampCount / total) * 100);
  const bar = document.getElementById('progress-bar');
  bar.style.width = percent + '%';
  bar.innerText = `${stampCount} / ${total} 完了`;
}

document.getElementById('show-hints').addEventListener('click', () => {
  document.getElementById('hint-modal').style.display = 'flex';
  updateProgress();
});
document.getElementById('close-hints').addEventListener('click', () => {
  document.getElementById('hint-modal').style.display = 'none';
});

function showCompletionModal() {
  document.getElementById('completion-modal').style.display = 'flex';
}
document.getElementById('return-start').addEventListener('click', () => {
  document.getElementById('completion-modal').style.display = 'none';
  map.setView(startLocation, 0);
  createCurrentMarker(L.latLng(startLocation)); 
});

updateProgress();
updateDistances();