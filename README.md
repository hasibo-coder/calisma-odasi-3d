# 🍋 Mersin Mühendis Odası 3D

İki Mersinli mühendis kardeşin dar çalışma odasının oynanabilir 3D modeli.
Eşyaları sürükleyip döndürün; sağdaki **verimlilik puanı** her harekette yeniden hesaplanır. Hedef: **100/100**.

▶️ **Oyna:** https://hasibo-coder.github.io/calisma-odasi-3d/ (GitHub Pages açıldıktan sonra)

## Nasıl oynanır
| İşlem | Kontrol |
|---|---|
| Eşyayı taşı | Fareyle sürükle (5 cm ızgaraya yapışır) |
| Kamerayı çevir / yakınlaş | Boşlukta sürükle / tekerlek |
| Döndür | `R` 90°, `Shift+R` −90°, `Q`/`E` 15° |
| Depoya kaldır | `Del` (geri koymak için paneldeki **Depo**) |
| Geri al | `Ctrl+Z` |
| Görünüm | `T` üstten plan, `V` 3D |
| İçinde gez | 🚶 düğmesi → `W A S D`, `Shift` koş, `Esc` çık |

Kaydetme: 3 kayıt yuvası (tarayıcıda saklanır) + JSON dışa/içe aktarma, böylece düzeni kardeşinize gönderebilirsiniz.
**Oda ayarları** panelinden gerçek ölçüleri ve isimlerinizi girin.

## Puan kuralları
| Kural | Puan |
|---|---|
| Eşyalar birbirine girmiyor (sandalye masa altına girebilir) | 25 |
| Giriş ağzının önü 90 cm boş | 15 |
| Dolap önünde 60 cm kapak açılma alanı | 15 |
| Girişten iki çalışma masasına 60 cm genişliğinde yürüme yolu (ızgara üzerinde BFS) | 20 |
| Çalışma masalarının arkasında 80 cm sandalye alanı | 10 |
| Gün ışığı yandan geliyor (pencereye sırt/yüz dönük değil, pencereye yakın) | 15 |

Kuralı bozan eşya kırmızı yanar.

## Önerilen düzen
- İki çalışma masası sağ duvarda yan yana; pencere solda kalır, ekrana parlama olmaz.
- Odada 2 kişi ve 2 sandalye var; sandalyeler çalışma masalarında.
- Şu an boş duran iki masa karşı duvara geçer, sandalye gerektirmez:
  - **Ortak lab/proje tezgâhı:** sandalyeyi çevirip ~1 m kayınca ulaşılır.
  - **Çay, yazıcı & evrak istasyonu:** ayakta kullanılır.
- Dolap önü ve giriş ağzı boş; çantalar girişteki askı rayına.
- Kişisel dokunuşlar: Kızkalesi posteri, teknik çizim posteri, "33 MRS 33" plaka, limon ağacı, sprint tahtası, "Gel gari, çay demlendi!" tabelası.

**📷 Şu anki hâli** düğmesi fotoğraflardaki mevcut düzeni yaklaşık olarak gösterir (≈30 puan).

## Teknik
Saf HTML + [three.js 0.160](https://threejs.org) (CDN), derleme gerekmez. Yerelde çalıştırmak için:

```
python -m http.server 8333
```

Ölçüler fotoğraftan tahmindir (oda ≈ 3,0 × 5,0 m, tavan 2,7 m, masa 120 × 60 cm).
