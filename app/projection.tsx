"use client";

import { useState } from "react";
import type { Product } from "@/lib/catalog";
import { projectorMatches } from "@/lib/projectors";
import "./projection.css";

export type Projection = {
  purpose: string;
  resolution: string;
  near: boolean;
  budget: number;
};
type Translate = (en: string, ms: string, zh: string) => string;
const defaults: Projection = {
  purpose: "",
  resolution: "",
  near: false,
  budget: 0,
};
const priceCaps = [1500, 2500, 4000, 6000, 10000, 15000];
const ratios = ["16:9", "16:10", "4:3"];

export function ProjectorFinder({
  products,
  tr,
  apply,
  initial,
}: {
  products: Product[];
  tr: Translate;
  apply: (prefs: Projection) => void;
  initial: Projection | null;
}) {
  const [prefs, setPrefs] = useState<Projection>(() => ({
    ...defaults,
    ...initial,
    purpose: initial?.purpose === "any" ? "" : (initial?.purpose ?? ""),
    resolution:
      initial?.resolution === "any" ? "" : (initial?.resolution ?? ""),
  }));
  const { purpose, resolution, near, budget } = prefs;
  const amounts =
    budget > 0 && !priceCaps.includes(budget)
      ? [...priceCaps, budget].sort((a, b) => a - b)
      : priceCaps;
  const count = products.filter((v) =>
    projectorMatches(v, purpose, budget, resolution, near),
  ).length;
  return (
    <div className="projection">
      <div className="projectionFields">
        <label>
          {tr("Main use", "Kegunaan utama", "主要用途")}
          <select
            value={purpose}
            onChange={(e) => setPrefs({ ...prefs, purpose: e.target.value })}
          >
            <option value="">
              {tr("All uses", "Semua kegunaan", "所有用途")}
            </option>
            <option value="cinema">
              {tr(
                "Home cinema & gaming",
                "Pawagam rumah & permainan",
                "家庭影院与游戏",
              )}
            </option>
            <option value="meeting">
              {tr(
                "Meetings & presentations",
                "Mesyuarat & pembentangan",
                "会议与演示",
              )}
            </option>
            <option value="portable">
              {tr("Portable", "Mudah alih", "便携使用")}
            </option>
            <option value="classroom">
              {tr("Teaching & training", "Pengajaran & latihan", "教学与培训")}
            </option>
          </select>
        </label>
        <label>
          {tr("Max budget", "Bajet maksimum", "预算上限")}
          <select
            value={budget}
            onChange={(e) =>
              setPrefs({ ...prefs, budget: Number(e.target.value) })
            }
          >
            <option value={0}>{tr("No limit", "Tiada had", "不限")}</option>
            {amounts.map((amount) => (
              <option key={amount} value={amount}>
                RM {amount.toLocaleString("en-MY")}
              </option>
            ))}
          </select>
        </label>
        <label>
          {tr("Resolution", "Resolusi", "分辨率")}
          <select
            value={resolution}
            onChange={(e) => setPrefs({ ...prefs, resolution: e.target.value })}
          >
            <option value="">{tr("Any", "Semua", "不限")}</option>
            <option value="hd">Full HD</option>
            <option value="4k">4K UHD</option>
          </select>
        </label>
      </div>
      <label className="projectionThrow">
        <input
          type="checkbox"
          checked={near}
          onChange={(e) => setPrefs({ ...prefs, near: e.target.checked })}
        />
        {tr(
          "Short or ultra-short throw only",
          "Jarak tayangan dekat atau sangat dekat sahaja",
          "仅限短焦或超短焦",
        )}
      </label>
      <div className="projectionActions">
        <button
          type="button"
          className="btn"
          disabled={!count}
          onClick={() => apply(prefs)}
        >
          <span aria-live="polite" aria-atomic="true">
            {tr(
              count === 1 ? "Show 1 projector" : `Show ${count} projectors`,
              `Lihat ${count} projektor`,
              `查看 ${count} 款投影仪`,
            )}
          </span>
        </button>
        <button
          type="button"
          className="textBtn"
          onClick={() => setPrefs(defaults)}
        >
          {tr("Reset", "Set semula", "重置")}
        </button>
      </div>
      {!count && (
        <p className="projectionHelp">
          {tr(
            "No matches. Try a higher budget or clear a filter.",
            "Tiada padanan. Cuba naikkan bajet atau buang satu penapis.",
            "未找到匹配的产品。请尝试提高预算或移除筛选条件。",
          )}
        </p>
      )}
      <ScreenCalculator tr={tr} />
    </div>
  );
}

function ScreenCalculator({ tr }: { tr: Translate }) {
  const [diagonal, setDiagonal] = useState(100);
  const [ratio, setRatio] = useState(ratios[0]);
  const [x, y] = ratio.split(":").map(Number);
  const units = diagonal / Math.hypot(x, y);
  const width = Math.round(units * x * 2.54);
  const height = Math.round(units * y * 2.54);
  const format = tr("Aspect ratio", "Nisbah aspek", "画面比例");
  const unit = tr("inches", "inci", "英寸");
  return (
    <section className="projectionCalculator">
      <h3>
        {tr(
          "Screen size calculator",
          "Kalkulator saiz skrin",
          "屏幕尺寸计算器",
        )}
      </h3>
      <div className="projectionRow">
        <span>{format}</span>
        <div role="group" aria-label={format} className="projectionRatios">
          {ratios.map((value) => (
            <button
              type="button"
              key={value}
              aria-pressed={ratio === value}
              onClick={() => setRatio(value)}
            >
              {value}
            </button>
          ))}
        </div>
      </div>
      <label className="projectionSlider">
        <span className="projectionRow">
          {tr("Screen diagonal", "Diagonal skrin", "屏幕对角线")}{" "}
          <strong>{diagonal}″</strong>
        </span>
        <input
          type="range"
          min={60}
          max={180}
          step={1}
          value={diagonal}
          aria-valuetext={`${diagonal} ${unit}`}
          onChange={(e) => setDiagonal(Number(e.target.value))}
        />
      </label>
      <div className="projectionPreview" aria-hidden="true">
        {/* 180 inches at 4:3 produces the tallest preview, at 108 inches high. */}
        <div
          style={{
            height: `${((units * y) / 108) * 84}%`,
            aspectRatio: `${x} / ${y}`,
          }}
        />
      </div>
      <div className="projectionRow">
        <span>{tr("Width × height", "Lebar × tinggi", "宽 × 高")}</span>
        <output>
          {width} × {height} cm
        </output>
      </div>
      <p className="projectionHelp">
        {tr(
          "These image dimensions are separate from the filters. Check the model’s throw distance and mounting space before installation.",
          "Ukuran imej ini tidak mengubah penapis. Semak jarak tayangan model dan ruang pemasangan terlebih dahulu.",
          "画面尺寸不会影响筛选结果。安装前请核对所选机型的投射距离和安装空间。",
        )}
      </p>
    </section>
  );
}
