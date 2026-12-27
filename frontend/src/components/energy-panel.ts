// The energy panel on the card: see ../energy-panel.ts for its option and its values. It only reads: a tap opens a
// page of the dashboard, and never calls a service.

import { css, html, LitElement, nothing, type PropertyValues } from "lit";
import { dayCurve, midnight, panelModel, type EnergyPanelOptions, type PanelRow } from "../energy-panel.ts";
import { fetchSolarRows, solarCurvePath, type StatRow } from "../energy.ts";
import { translate, type I18nKey } from "../i18n.ts";
import { tokens } from "../styles.ts";
import type { ReplayInfo } from "../timetravel/types.ts";
import type { HomeAssistant } from "../types.ts";

/** The recorder has a new mean each five minutes. */
const REFRESH_MS = 300000;

export class Fp3dEnergyPanel extends LitElement {
  static properties = {
    hass: { attribute: false },
    options: { attribute: false },
    replay: { attribute: false },
    folded: { type: Boolean },
    _rows: { state: true },
    _open: { state: true },
  };

  declare hass: HomeAssistant;
  declare options: EnergyPanelOptions;
  /** Time travel: the values and the curve are the ones of that moment. */
  declare replay: ReplayInfo | null;
  /** Starts with only the power now, for a small screen. */
  declare folded: boolean;
  private declare _rows: Record<string, StatRow[]> | null;
  /** What the person chose, or null: `folded` decides. */
  private declare _open: boolean | null;
  private timer: ReturnType<typeof setInterval> | undefined;

  constructor() {
    super();
    this.replay = null;
    this.folded = false;
    this._rows = null;
    this._open = null;
  }

  connectedCallback(): void {
    super.connectedCallback();
    this.timer = setInterval(() => void this.load(), REFRESH_MS);
    document.addEventListener("visibilitychange", this.onVisible);
    if (this.hasUpdated) void this.load();
  }

  disconnectedCallback(): void {
    super.disconnectedCallback();
    clearInterval(this.timer);
    document.removeEventListener("visibilitychange", this.onVisible);
  }

  protected updated(changed: PropertyValues): void {
    const before = changed.get("options") as EnergyPanelOptions | undefined;
    if (changed.has("options") && before?.power !== this.options.power) void this.load();
    // back from the past: the curve has a gap since the start of time travel
    else if (changed.get("replay") && !this.replay) void this.load();
  }

  private readonly onVisible = () => void this.load();

  private async load(): Promise<void> {
    if (document.hidden || this.replay) return;
    const { power } = this.options;
    const rows = await fetchSolarRows(this.hass, [power], midnight(this.hass, Date.now()));
    if (power === this.options.power) this._rows = rows;
  }

  /** The mean power (W) of each five minutes since midnight. */
  private curve(): number[] | null {
    const now = this.replay?.t ?? Date.now();
    const { power } = this.options;
    const rows = this.replay ? this.replay.stats([power], midnight(this.hass, now), now + 1) : this._rows;
    return dayCurve(this.hass, power, rows?.[power] ?? [], now, !this.replay);
  }

  private open(): void {
    this.dispatchEvent(new CustomEvent("energy-open", { detail: { path: this.options.navigate } }));
  }

  protected render() {
    const t = (key: I18nKey) => translate(this.hass, key);
    const curve = this.curve();
    const model = panelModel(this.hass, this.options, curve);
    if (model.power === null && !model.rows.length) return nothing;
    const folded = !(this._open ?? !this.folded);
    return html`<section aria-label=${t("epanel_title")}>
      <button class="head" aria-expanded=${!folded} @click=${() => (this._open = folded)}>
        <span class="title">⚡ ${folded ? nothing : t("epanel_title")}</span>
        <b>${model.power ?? "–"}</b>
        <span aria-hidden="true">${folded ? "▾" : "▴"}</span>
      </button>
      ${folded ? nothing : this.options.navigate ? html`<button class="body" title=${t("epanel_open")} @click=${() => this.open()}>${this.body(model, curve)}</button>` : html`<div class="body">${this.body(model, curve)}</div>`}
    </section>`;
  }

  private body(model: ReturnType<typeof panelModel>, curve: number[] | null) {
    const t = (key: I18nKey) => translate(this.hass, key);
    return html`${curve && model.peak ? this.graph(curve, `${t("epanel_peak")} ${model.peak}`) : nothing}
      ${model.rows.length
        ? html`<span class="rows">${model.rows.map((row: PanelRow) => html`<span class="label">${t(`epanel_${row.key}`)}</span><span class="value"><b>${row.value}</b>${row.cost ? html` <span>${row.cost}</span>` : nothing}</span>`)}</span>`
        : nothing}
      ${model.phases.map(
        (phase) => html`<span class="phase"><span class="label">${phase.name}</span><span class="value">${phase.value}</span><span class="bar"><span style="width:${(phase.share * 100).toFixed(1)}%"></span></span></span>`,
      )}`;
  }

  private graph(curve: number[], peak: string) {
    const path = solarCurvePath(curve, Math.max(...curve));
    return html`<span class="graph">
      <svg viewBox="0 0 220 44" preserveAspectRatio="none" aria-hidden="true"><path class="area" d=${path.area}></path><path class="line" d=${path.line}></path></svg>
      <span class="label">${peak}</span>
    </span>`;
  }

  static styles = [
    tokens,
    css`
      :host {
        position: absolute;
        display: flex;
        min-height: 42px;
        max-width: min(250px, calc(100% - 24px));
      }
      section {
        display: grid;
        border: 1px solid var(--fp3d-line);
        border-radius: 14px;
        background: var(--fp3d-chrome);
        color: var(--fp3d-text);
        box-shadow: var(--fp3d-shadow);
        font-size: 13px;
        overflow: hidden auto;
      }
      button {
        border: 0;
        background: none;
        color: inherit;
        font: inherit;
        text-align: start;
        cursor: pointer;
      }
      button:focus-visible {
        outline: 2px solid var(--fp3d-accent);
        outline-offset: -2px;
      }
      .head {
        display: flex;
        align-items: center;
        gap: 10px;
        min-height: 40px;
        padding: 6px 12px;
      }
      .head b {
        margin-inline-start: auto;
        color: var(--fp3d-warm);
        font-size: 16px;
      }
      .body {
        display: grid;
        gap: 8px;
        padding: 2px 12px 12px;
      }
      .label {
        color: var(--fp3d-muted);
      }
      .rows {
        display: grid;
        grid-template-columns: auto auto;
        gap: 4px 12px;
        align-items: baseline;
      }
      .value {
        text-align: end;
        font-variant-numeric: tabular-nums;
      }
      .rows .value span {
        display: block;
        color: var(--fp3d-accent);
      }
      .graph {
        display: grid;
        gap: 2px;
        font-size: 11px;
      }
      svg {
        width: 100%;
        height: 44px;
      }
      .line {
        fill: none;
        stroke: var(--fp3d-warm);
        stroke-width: 1.5;
        vector-effect: non-scaling-stroke;
      }
      .area {
        fill: color-mix(in srgb, var(--fp3d-warm) 22%, transparent);
      }
      .phase {
        display: grid;
        grid-template-columns: 1fr auto;
        gap: 2px 12px;
        font-size: 12px;
      }
      .bar {
        grid-column: 1 / -1;
        height: 4px;
        border-radius: 2px;
        background: var(--fp3d-line);
      }
      .bar span {
        display: block;
        height: 100%;
        border-radius: inherit;
        background: var(--fp3d-warm);
      }
    `,
  ];
}

if (!customElements.get("fp3d-energy-panel")) customElements.define("fp3d-energy-panel", Fp3dEnergyPanel);
