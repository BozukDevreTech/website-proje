let seciliDil = "Python";
let adimlar = [];
let aktifAdim = 0;

const ornekKodlar = {
  "Python": `liste = []\nsayac = 0\nwhile sayac < 3:\n    sayi = (sayac + 1) * 10\n    liste.append(sayi)\n    sayac += 1\nprint("Oluşan liste:", liste)`,
  "C#": `int sayac = 0;\nint toplam = 0;\nfor (int i = 1; i <= 3; i++) {\n    sayac = i;\n    toplam += sayac * 5;\n}\nConsole.WriteLine("Toplam: " + toplam);`,
  "Java": `int a = 12;\nint b = 4;\nint sonuc = (a + b) / 2;\nSystem.out.println("Ortalama: " + sonuc);`,
  "C++": `int x = 3;\nint faktoriyel = 1;\nfor(int i = 1; i <= x; i++) {\n    faktoriyel *= i;\n}\ncout << "Sonuc: " << faktoriyel;`,
  "JavaScript": `let notlar = [70, 85, 90];\nlet toplam = 0;\nfor (let n of notlar) {\n  toplam += n;\n}\nconsole.log("Toplam:", toplam);`
};

window.onload = () => {
  const kayitliKey = localStorage.getItem("bdt_gemini_key");
  if (kayitliKey) {
    document.getElementById("apiKeyInput").value = kayitliKey;
  }
  document.getElementById("kodAlani").value = ornekKodlar["Python"];
};

function dilSec(dil, eleman) {
  seciliDil = dil;
  document.querySelectorAll("nav a").forEach(a => a.classList.remove("nav-aktif"));
  eleman.classList.add("nav-aktif");

  document.getElementById("dilBaslik").innerHTML = `${dil} <i>"Kod Görselleştirici"</i> Çalışması`;
  document.getElementById("editorEtiket").innerText = `// ${dil} Kodunuz:`;
  document.getElementById("kodAlani").value = ornekKodlar[dil];
  duzenlemeModu();
}

function duzenlemeModu() {
  document.getElementById("kodAlani").style.display = "block";
  document.getElementById("satirIzleyici").style.display = "none";
  document.getElementById("adimKontrolleri").style.display = "none";
  document.getElementById("duzenleBtn").style.display = "none";
}

async function koduAnalizEt() {
  const apiKey = document.getElementById("apiKeyInput").value.trim();
  const kod = document.getElementById("kodAlani").value;

  if (!apiKey) {
    alert("Lütfen önce Gemini API Anahtarınızı giriniz.");
    return;
  }
  localStorage.setItem("bdt_gemini_key", apiKey);

  const btn = document.getElementById("baslatBtn");
  btn.disabled = true;
  btn.innerText = "⏳ Analiz Ediliyor...";

  const prompt = `Sen bir kod çalıştırma simülatörüsün. Aşağıdaki ${seciliDil} kodunun satır satır çalışmasını adım adım simüle et.
Sadece geçerli bir JSON dizisi (array) döndür.
Her eleman şu formatta olmalı:
{
  "line": 1,
  "explanation": "Bu satırda sayac değişkenine 0 değeri atandı.",
  "variables": {"sayac": "0"},
  "output": ""
}
Kurallar:
- "line" 1'den başlayan gerçek satır numarası olmalı.
- "explanation" o satırın o an ne yaptığını sade, öğretici Türkçe ile açıklamalı.
- "variables" o ana kadar oluşan tüm değişkenlerin güncel değerlerini string olarak içermeli.
- "output" o ana kadar ekrana yazdırılan tüm konsol çıktılarını içermeli.

Kod:
${kod}`;

  try {
    const endpoint = "https://" + "https://googleapis.com" + apiKey;
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: "application/json" }
      })
    });

    const data = await res.json();
    if (data.error) throw new Error(data.error.message);

    const yanitMetni = data.candidates[0].content.parts[0].text;
    adimlar = JSON.parse(yanitMetni);
    aktifAdim = 0;

    satirlariOlustur(kod);
    adimiGoster();

    document.getElementById("kodAlani").style.display = "none";
    document.getElementById("satirIzleyici").style.display = "block";
    document.getElementById("adimKontrolleri").style.display = "flex";
    document.getElementById("duzenleBtn").style.display = "inline-block";
  } catch (err) {
    alert("Hata oluştu: " + err.message);
  } finally {
    btn.disabled = false;
    btn.innerText = "▶ Kodu Çalıştır & Açıkla";
  }
}

function satirlariOlustur(kod) {
  const izleyici = document.getElementById("satirIzleyici");
  izleyici.innerHTML = "";
  kod.split("\n").forEach((metin, i) => {
    const div = document.createElement("div");
    div.className = "kod-satiri";
    div.id = `satir-${i + 1}`;
    div.innerHTML = `<span class="satir-no">${i + 1}</span><span>${htmlTemizle(metin) || " "}</span>`;
    izleyici.appendChild(div);
  });
}

function adimiGoster() {
  if (!adimlar.length) return;
  const adim = adimlar[aktifAdim];

  document.querySelectorAll(".kod-satiri").forEach(el => el.classList.remove("aktif"));
  document.querySelectorAll(".aciklama-balonu").forEach(el => el.remove());

  const aktifSatir = document.getElementById(`satir-${adim.line}`);
  if (aktifSatir) {
    aktifSatir.classList.add("aktif");
    const balon = document.createElement("div");
    balon.className = "aciklama-balonu";
    balon.innerText = adim.explanation;
    aktifSatir.appendChild(balon);
  }

  const kutu = document.getElementById("degiskenKutusu");
  kutu.innerHTML = "";
  const vars = adim.variables || {};
  const anahtarlar = Object.keys(vars);

  if (anahtarlar.length === 0) {
    kutu.innerHTML = `<div style="color:#94a3b8; font-size:15px;">Henüz değişken tanımlanmadı</div>`;
  } else {
    anahtarlar.forEach(k => {
      kutu.innerHTML += `
        <div class="degisken-karti">
          <div class="degisken-adi fontNova">${htmlTemizle(k)}</div>
          <div class="degisken-degeri">${htmlTemizle(String(vars[k]))}</div>
        </div>`;
    });
  }

  document.getElementById("konsolCiktisi").innerText = adim.output || ">>> (Henüz çıktı yok)";
  document.getElementById("adimSayaci").innerText = `Adım: ${aktifAdim + 1} / ${adimlar.length}`;
  document.getElementById("geriBtn").disabled = aktifAdim === 0;
  document.getElementById("ileriBtn").disabled = aktifAdim === adimlar.length - 1;
}

function adimDegistir(yon) {
  const yeni = aktifAdim + yon;
  if (yeni >= 0 && yeni < adimlar.length) {
    aktifAdim = yeni;
    adimiGoster();
  }
}

function htmlTemizle(str) {
  return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
