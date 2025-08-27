const puppeteer = require("puppeteer");
const fs = require("fs");

(async () => {
  const messages = [
    "gm ser",
    "hello!",
    "good morning ser",
    "wishing you a great day!",
    "🔥 wagmi ser"
  ];

  const browser = await puppeteer.launch({
    headless: true, // tanpa GUI (cocok untuk VPS)
    args: ["--no-sandbox", "--disable-setuid-sandbox"]
  });

  const page = await browser.newPage();

  // --- cek apakah cookies sudah ada ---
  let hasCookies = false;
  if (fs.existsSync("cookies.json")) {
    const cookies = JSON.parse(fs.readFileSync("cookies.json"));
    if (cookies.length > 0) {
      for (let cookie of cookies) {
        await page.setCookie(cookie);
      }
      hasCookies = true;
      console.log("✅ Cookies dimuat, auto login...");
    }
  }

  if (!hasCookies) {
    // pertama kali: login manual
    await page.goto("https://discord.com/login", { waitUntil: "networkidle2" });
    console.log("➡️ Login dulu (1 menit waktu)...");

    await page.waitForTimeout(60000); // kasih waktu 1 menit login

    // simpan cookies
    const client = await page.target().createCDPSession();
    const storage = await client.send("Storage.getCookies", {});
    fs.writeFileSync("cookies.json", JSON.stringify(storage.cookies, null, 2));
    console.log("✅ Cookies disimpan!");
  }

  // buka channel target
  await page.goto("https://discord.com/channels/1124887310333382768/1124887311075790881", {
    waitUntil: "networkidle2",
  });

  // loop auto kirim & hapus
  setInterval(async () => {
    try {
      const randomMsg = messages[Math.floor(Math.random() * messages.length)];
      const box = await page.$("div[role='textbox']");

      if (box) {
        await box.type(randomMsg, { delay: 100 });
        await page.keyboard.press("Enter");
        console.log("✅ Mengirim:", randomMsg);

        // tunggu pesan terkirim
        await page.waitForTimeout(3000);

        // hapus pesan terakhir
        await page.keyboard.press("ArrowUp"); // pilih pesan terakhir
        await page.waitForTimeout(500);
        await page.keyboard.down("Control");
        await page.keyboard.press("A");
        await page.keyboard.up("Control");
        await page.keyboard.press("Backspace");
        await page.keyboard.press("Enter");
        console.log("🗑 Pesan dihapus");
      } else {
        console.log("⚠️ Tidak menemukan textbox.");
      }
    } catch (e) {
      console.error("⚠️ Error:", e.message);
    }
  }, 20000); // tiap 20 detik
})();
