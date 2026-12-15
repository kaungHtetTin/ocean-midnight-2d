import type { Day } from "./types";
import { formatDate, formatTime } from "./date";
import { compareScheduleTimes } from "./scheduleOrder";

const IMAGE_WIDTH = 1080;
const IMAGE_HEIGHT = (IMAGE_WIDTH / 9) * 14;

export async function renderResultImage(day: Day): Promise<Blob> {
  if (!day.latest || !day.results.length)
    throw new Error("ထွက်ဂဏန်း မရှိသေးပါ။");
  // Public results contain only released digits. Add every scheduled time so
  // saving from one result card still includes the whole day's timetable.
  const cards = day.schedules.map((schedule) => ({
    time: schedule.time,
    result: day.results.find(
      (result) => result.time === schedule.time,
    ),
  }));
  for (const result of day.results) {
    if (!cards.some((card) => card.time === result.time)) {
      cards.push({ time: result.time, result });
    }
  }
  cards.sort((a, b) => compareScheduleTimes(a.time, b.time));
  const columns = 3;
  const sidePadding = 70;
  const gap = 18;
  const cardWidth =
    (IMAGE_WIDTH - sidePadding * 2 - gap * (columns - 1)) / columns;
  // Match Home's 390px mobile layout: three 111.33px-wide, 100px-high cards.
  // Keep the same proportions in the high-resolution photo.
  const cardHeight = Math.round(cardWidth * 100 / ((390 - 36 - 20) / 3));
  const rows = Math.ceil(cards.length / columns);
  const gridTop = 850;
  const rowGap = 18;
  const imageHeight = Math.max(
    IMAGE_HEIGHT,
    gridTop + rows * cardHeight + Math.max(0, rows - 1) * rowGap + 170,
  );
  await document.fonts.ready;

  const canvas = document.createElement("canvas");
  canvas.width = IMAGE_WIDTH;
  canvas.height = imageHeight;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("ဒီ browser မှာ ပုံထုတ်၍မရပါ။");

  const round = (
    x: number,
    y: number,
    w: number,
    h: number,
    radius: number,
    fill: string,
  ) => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, radius);
    ctx.fill();
  };
  const text = (
    value: string,
    x: number,
    y: number,
    size: number,
    color: string,
    weight = 600,
    align: CanvasTextAlign = "left",
  ) => {
    ctx.fillStyle = color;
    ctx.font = `${weight} ${size}px "Noto Sans Myanmar", Arial, sans-serif`;
    ctx.textAlign = align;
    ctx.fillText(value, x, y);
  };

  ctx.fillStyle = "#041321";
  ctx.fillRect(0, 0, IMAGE_WIDTH, imageHeight);
  try {
    const background = new Image();
    background.src = import.meta.env.DEV
      ? "/brand/background.jpg"
      : new URL("brand/background.jpg", document.baseURI).href;
    await background.decode();
    const scale = Math.max(
      IMAGE_WIDTH / background.naturalWidth,
      imageHeight / background.naturalHeight,
    );
    const width = background.naturalWidth * scale;
    const height = background.naturalHeight * scale;
    ctx.drawImage(background, (IMAGE_WIDTH - width) / 2, (imageHeight - height) / 2, width, height);
    ctx.fillStyle = "#020c1840";
    ctx.fillRect(0, 0, IMAGE_WIDTH, imageHeight);
  } catch {
    // Retain the midnight fill when the background cannot be loaded.
  }
  const header = ctx.createLinearGradient(0, 0, IMAGE_WIDTH, 270);
  header.addColorStop(0, "#082a4380");
  header.addColorStop(1, "#04132130");
  ctx.fillStyle = header;
  ctx.fillRect(0, 0, IMAGE_WIDTH, 275);

  text("Ocean Midnight", 64, 112, 62, "#edf8ff", 900);
  text("2D RESULT", 68, 166, 27, "#74e3ff", 700);
  text(formatDate(day.date, true), 68, 225, 28, "#d5e0ea", 500);

  try {
    const image = new Image();
    image.src = import.meta.env.DEV
      ? "/brand/logo.jpg"
      : new URL("brand/logo.jpg", document.baseURI).href;
    await image.decode();
    ctx.save();
    ctx.beginPath();
    ctx.arc(895, 135, 95, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(image, 800, 40, 190, 190);
    ctx.restore();
    ctx.strokeStyle = "#74e3ff";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(895, 135, 97, 0, Math.PI * 2);
    ctx.stroke();
  } catch {
    // Keep the results poster usable when its optional mascot artwork is unavailable.
  }

  round(36, 280, 1008, imageHeight - 326, 38, "#04172670");
  round(70, 315, 940, 430, 30, "#082d45ed");
  round(70, 315, 940, 430, 30, "#ffffff08");
  text("LATEST RESULT", IMAGE_WIDTH / 2, 382, 27, "#74e3ff", 700, "center");
  text(day.latest.number, IMAGE_WIDTH / 2, 592, 210, "#edf8ff", 900, "center");
  text(
    formatTime(day.latest.time),
    IMAGE_WIDTH / 2,
    674,
    38,
    "#b7f2ff",
    700,
    "center",
  );
  text(
    `Updated ${formatTime(day.latest.time)}`,
    IMAGE_WIDTH / 2,
    716,
    21,
    "#abc5d8",
    500,
    "center",
  );

  text("DAILY RESULTS", 75, 815, 29, "#edf8ff", 800);
  text(
    `${day.results.length} / ${cards.length} published`,
    1005,
    815,
    23,
    "#bdcbd8",
    500,
    "right",
  );

  cards.forEach(({ time, result }, index) => {
    const column = index % columns;
    const row = Math.floor(index / columns);
    const x = sidePadding + column * (cardWidth + gap);
    const y = gridTop + row * (cardHeight + rowGap);
    const isLatest = result?.id === day.latest?.id;
    round(
      x,
      y,
      cardWidth,
      cardHeight,
      Math.min(24, cardHeight * 0.18),
      isLatest ? "#10465eea" : "#08273de8",
    );
    if (isLatest) {
      ctx.strokeStyle = "#74e3ff";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(x, y, cardWidth, cardHeight, Math.min(24, cardHeight * 0.18));
      ctx.stroke();
    }

    const compact = cardHeight < 105;
    text(
      formatTime(time),
      x + cardWidth / 2,
      y + cardHeight * (compact ? 0.36 : 0.38),
      Math.min(compact ? 18 : 25, cardHeight * 0.19),
      "#abc5d8",
      600,
      "center",
    );
    text(
      result?.number ?? "—",
      x + cardWidth / 2,
      y + cardHeight * (compact ? 0.79 : 0.82),
      Math.min(compact ? 33 : 58, cardHeight * 0.43),
      "#edf8ff",
      900,
      "center",
    );
  });

  text(
    `Myanmar Time (UTC+6:30) · ${formatTime(day.latest.time)}`,
    IMAGE_WIDTH / 2,
    imageHeight - 110,
    21,
    "#bdcbd8",
    500,
    "center",
  );
  text(
    "Ocean Midnight 2D Result",
    IMAGE_WIDTH / 2,
    imageHeight - 66,
    22,
    "#74e3ff",
    700,
    "center",
  );

  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("ပုံသိမ်း၍ မရပါ။"))),
      "image/png",
    ),
  );
}
