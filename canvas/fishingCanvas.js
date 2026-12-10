const { createCanvas, loadImage } = require("@napi-rs/canvas");
const path = require("path");
const E = require("../systems/emojis");
async function render(s) {
  const c = createCanvas(960, 540),
    x = c.getContext("2d");
  x.imageSmoothingEnabled = false;
  x.fillStyle = "#36bddf";
  x.fillRect(0, 0, 960, 540);
  try {
    x.drawImage(
      await loadImage(path.join(__dirname, "../jpeg", s.weather + ".jpeg")),
      0,
      0,
      960,
      540,
    );
  } catch {}
  x.fillStyle = "#795337";
  x.fillRect(0, 390, 480, 150);
  x.fillStyle = "#65b82f";
  x.fillRect(0, 390, 480, 16);
  x.fillStyle = "#1789bc";
  x.fillRect(480, 405, 480, 135);
  const stool = await E.sprite("Fishing Stool");
  if (stool) x.drawImage(stool, 320, 310, 100, 100);
  try {
    x.drawImage(
      await loadImage(path.join(__dirname, "../assets/fishing_idle.png")),
      300,
      220,
      150,
      180,
    );
  } catch {
    x.fillStyle = "#efbd86";
    x.fillRect(350, 275, 55, 55);
    x.fillStyle = "#263b56";
    x.fillRect(355, 330, 45, 50);
    x.fillStyle = "white";
    x.fillRect(380, 290, 20, 12);
    x.fillStyle = "black";
    x.fillRect(392, 290, 8, 12);
  }
  x.strokeStyle = "white";
  x.beginPath();
  x.moveTo(405, 325);
  x.lineTo(520, 250);
  x.lineTo(650, 420);
  x.stroke();
  x.fillStyle = "#ff5555";
  x.fillRect(645, 415, 12, 12);
  x.fillStyle = "#12334ddd";
  x.fillRect(20, 20, 920, 155);
  x.fillStyle = "white";
  x.font = "bold 28px sans-serif";
  x.fillText("GROWCONOMY • FISHING", 40, 55);
  x.font = "22px sans-serif";
  x.fillText(s.message, 40, 88);
  for (const [i, label, v, col] of [
    [0, "Tension", s.tension, "#f4aa43"],
    [1, "Catch progress", s.progress, "#65d56b"],
  ]) {
    x.fillStyle = "white";
    x.fillText(label, 40, 120 + i * 30);
    x.fillStyle = "#294b64";
    x.fillRect(230, 103 + i * 30, 650, 20);
    x.fillStyle = col;
    x.fillRect(
      230,
      103 + i * 30,
      (650 * Math.max(0, Math.min(100, v))) / 100,
      20,
    );
  }
  return c.toBuffer("image/png");
}
module.exports = render;
