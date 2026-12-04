const CACHE = 'happy-card-table-v2.3.0';
const VOICE_FILES=['call_landlord','grab_landlord','no_call','no_grab','no_thanks','cannot_follow','waiting','small_joker','big_joker','straight','cover','bomb','triple_single','triple_pair','plane','beat_you','rocket','four_with_two','consecutive_pairs','pair','triple','single'];
const VOICES=[1,2,3].flatMap(player=>VOICE_FILES.map(name=>`./audio/voice${player}/${name}.wav`));
const ASSETS = ['./','./index.html','./styles.css?v=2.3.0','./app.js?v=2.3.0','./game-engine.mjs','./manifest.webmanifest','./icon.svg',...VOICES];
self.addEventListener('install', event => event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(ASSETS)).then(() => self.skipWaiting())));
self.addEventListener('activate', event => event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key !== CACHE).map(key => caches.delete(key)))).then(() => self.clients.claim())));
self.addEventListener('fetch', event => { if (event.request.method !== 'GET') return; event.respondWith(fetch(event.request).then(response => { const copy = response.clone(); caches.open(CACHE).then(cache => cache.put(event.request, copy)); return response; }).catch(() => caches.match(event.request).then(hit => hit || caches.match('./index.html')))); });
