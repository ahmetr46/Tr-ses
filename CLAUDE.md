# Tr-ses: senaryodan, kullanıcının kendi sesiyle dikey video

Kullanıcı bir senaryo (ya da konu) verir → onun klonlanmış sesiyle okunur → sese bağlı animasyonlu dikey video
(1080x1920, 30 fps) render edilir → video kullanıcıya **indirme linkiyle** verilir.

Ses kullanıcının KENDİ sesidir (@bayfinans), kendi izniyle. `ses/referans.wav` başka birinin sesi yerine konmaz;
başkasının sesiyle üretim yapılmaz.

## Kurallar
- **Proje klasörü açma.** Her iş `is/` (çalışma) ve `cikti/` (bitmiş video) içinde döner; ikisi de git'e girmez.
  Yeni iş eskisinin üzerine yazar. Film kodu her seferinde `film/src/video/Film.tsx` + `kelimeler.ts`'dir.
- **Her çıktı ayrı verilir.** Kullanıcı videoyu o an indirir. Güncelleme istenirse yalnız yeni sürümü üret ve onun
  linkini ver (`render.sh` aynı adla `_v2`, `_v3` yazar); eski sürümü yeniden sunma.
- "başla" / senaryo verildiyse zincirin tamamı onaylıdır; adım adım onay sorma. Yalnız gerçek bir belirsizlikte sor.
- Uzun işlerden önce süreyi bir cümleyle söyle (CPU'da ses: 1 sn ses ≈ 40 sn üretim; render 10 sn video ≈ 2-4 dk).
- Ağır işleri (ses klonu, render) arka planda çalıştır, bitince devam et; aynı anda ikisini birden çalıştırma (bellek).

## Akış
1. **Metin** → `is/metin.txt`. Rakamları yazıyla yaz ("yüz lira", "iki bin yirmi altı"), tırnak kullanma, cümleler
   kısa. Kullanıcının senaryosu İngilizceyse Türkçeye çevir. Gerçek iddiaları doğrula; doğrulanamayanı yumuşat ve söyle.
   Konu verdiyse ~25-140 kelimelik senaryoyu sen yaz (açılış tek tuhaf/soru cümlesi, giriş-selam-çağrı yok).
2. **Ses** → `bash araclar/seslendir.sh` (`--tempo 1.0` varsayılan; Bay Finans temposu için 1.1-1.2).
   Çıktıdaki `METİN` / `DUYULAN` satırlarını karşılaştır. Yanlış okunan cümle: `--sadece "3" --tohum 101`
   (gerekirse 202 de dene, en iyisini seç). Metin değişince yalnız değişen cümleler yeniden üretilir.
3. **Film** → `film/src/video/Film.tsx`'i bu senaryoya göre yeniden yaz. Şablon zaten bu dosyada (Enflasyon örneği):
   kamera durakları (`KEYS`) ve her olay `S(i)` / `E(i)` kelime zamanlarına bağlı; `WORD_TIMES` `kelimeler.ts`'ten gelir;
   ses `staticFile('ses.wav')`; altyazı tek kelime. Ortak dokular `src/tex.ts`, karakter çizimi `src/chars/draw.ts`.
   `DURATION` son kelime + 0,7 sn. Türkçe karakterler (ğ ş ı İ) fontta olmalı.
   Tam Ricks tarzı film (40-78 sn, 3D dünya, ölçüm turları) istenirse `ricks-tarzi-animasyonlu-short` skill'ini izle.
4. **Kontrol** → render'dan önce 3-4 kare al ve bak:
   `cd film && node tools/storyboard.mjs kontrol "a:1.0,b:4.0,c:8.0"` → `film/out/storyboard/kontrol/storyboard.png`.
5. **Render** → `bash araclar/render.sh <ascii_ad>` (son satır mp4 yolu; ~60 sn video 10-15 MB).
6. **Teslim (indirme linki)**:
   - Artifact aracı varsa: videoyu ve indirme düğmesini taşıyan küçük bir sayfa yayınla; mp4'ü sayfanın asset
     deposuna yükle (`asset: true`, dosya başına 15 MB sınırı; büyükse `CRF=28 bash araclar/render.sh ...` ile küçült)
     ve sayfada `<video controls>` + `<a download>` ile ver. Kullanıcıya sayfa linkini ver.
   - Artifact yoksa: `git checkout --orphan` ile ayrı bir dal aç (yalnız o mp4, ör. `claude/video-<ad>`), push et,
     `https://github.com/ahmetr46/Tr-ses/raw/<dal>/<dosya>.mp4` linkini ver. Ana dala video commit'leme.
   - Bu bilgisayarda (Windows) çalışıyorsan ayrıca `~/Downloads/` içine kopyala.
   Mesajda: dosya adı, süre, boyut, metnin son hali; ses/görüntüde bilinen kusur varsa açıkça.

## Ses notları (bilinen tuzaklar)
- Klon her cümlenin sonuna 0,3-2 sn kuyruk (nefes, "mikrofon düşmesi" patlaması) ekler. `ses_bitir.py` parçayı son
  kelimeden sonraki ilk gerçek sessizlikte (tepe -50 dB) keser. Sabit pay patlamanın başını bırakır; ilk kısa çukurda
  kesmek son heceyi yutar ("artması" → "artmas").
- Klon sesi gerçek sese göre 3-12 kHz'de ~10 dB koyu ("buğuk"): `ses_bitir --tiz 6` (varsayılan) düzeltir.
- Whisper bazen nadir kelimeyi yanlış duyar ("file" → "fiil"); önce tohum değiştirip dene, sonra kulakla karar ver.
- Ses dosyası -14 LUFS; render.sh videoyu da -14 LUFS'e getirir.

## Yapı
- `.claude/skills/ricks-tarzi-animasyonlu-short/`: skill (kurallar, kontroller, tuzaklar) + Python betikleri
  (`ses_klon`, `ses_bitir`, `transkript_toplu`, `zaman_hizala`, `olcum`).
- `araclar/`: `seslendir.sh`, `render.sh`, `ortak.sh`, sabit sürümlü gereksinimler. `kurulum.sh`: bulut kurulumu.
- `ses/referans.wav` (9 sn, klonun öğrendiği ses), `referans_yedek.wav`.
- `film/`: Remotion 4.0.546 + three 0.181.2 + @react-three/fiber 9.4.0. Windows'ta `--gl=angle`, Linux'ta `swangle`.
