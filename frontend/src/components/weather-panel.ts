// The weather panel on the card: see ../weather-panel.ts for its option and its values. It only reads.

import { css, html, LitElement, nothing } from "lit";
import { translate } from "../i18n.ts";
import { tokens } from "../styles.ts";
import type { ReplayInfo } from "../timetravel/types.ts";
import type { HomeAssistant } from "../types.ts";
import { forecastHours, weatherPanelModel, type RawForecast, type WeatherPanelOptions } from "../weather-panel.ts";

/** The weather entity has an hourly forecast (`WeatherEntityFeature.FORECAST_HOURLY`). */
const HOURLY = 2;

export class Fp3dWeatherPanel extends LitElement {
  static properties = {
    hass: { attribute: false },
    options: { attribute: false },
    entity: { attribute: false },
    rain: { attribute: false },
    replay: { attribute: false },
    _open: { state: true },
    _forecast: { state: true },
  };

  declare hass: HomeAssistant;
  declare options: WeatherPanelOptions;
  /** The weather entity, or null for a home without one. */
  declare entity: string | null;
  /** The rain sensor of the plan: the panel and the 3D view say the same. */
  declare rain: string | null;
  /** Time travel: the past has no forecast. */
  declare replay: ReplayInfo | null;
  private declare _open: boolean;
  private declare _forecast: RawForecast[] | null;
  /** The entity whose forecast comes now, and how to stop it. */
  private source: string | null = null;
  private stop: Promise<(() => unknown) | null> | null = null;
  /** The card moves its warnings aside, so it must know each new width. */
  private readonly sizes = new ResizeObserver(() => this.dispatchEvent(new CustomEvent("resize")));

  constructor() {
    super();
    this.entity = null;
    this.rain = null;
    this.replay = null;
    this._open = false;
    this._forecast = null;
  }

  connectedCallback(): void {
    super.connectedCallback();
    this.sizes.observe(this);
    if (this.hasUpdated) this.follow();
  }

  disconnectedCallback(): void {
    super.disconnectedCallback();
    this.sizes.disconnect();
    this.follow(null);
  }

  protected updated(): void {
    this.follow();
  }

  private wanted(): string | null {
    if (!this._open || this.replay || !this.entity) return null;
    return Number(this.hass.states[this.entity]?.attributes.supported_features ?? 0) & HOURLY ? this.entity : null;
  }

  /** Home Assistant sends the forecast only while the panel is open. */
  private follow(entity = this.wanted()): void {
    if (entity === this.source) return;
    void this.stop?.then((stop) => stop?.());
    this.source = entity;
    this.stop = null;
    if (!entity) return;
    this._forecast = null;
    const show = (msg: { forecast: RawForecast[] | null }) => {
      if (this.source === entity) this._forecast = msg.forecast;
    };
    // without a forecast, the panel keeps its other values
    this.stop = this.hass.connection.subscribeMessage(show, { type: "weather/subscribe_forecast", forecast_type: "hourly", entity_id: entity }).catch(() => null);
  }

  protected render() {
    const model = weatherPanelModel(this.hass, this.options, this.entity, this.rain);
    if (!model) return nothing;
    const hours = this.wanted() ? forecastHours(this.hass, this._forecast, Date.now()) : [];
    const more = this._open && (hours.length || model.details.length || model.source);
    return html`<section aria-label=${translate(this.hass, "wx_title")}>
      <button class="head" aria-expanded=${this._open} @click=${() => (this._open = !this._open)}>
        ${model.icon ? html`<span class="icon" aria-hidden="true">${model.icon}</span>` : nothing}
        ${model.outside ? html`<span class="place"><span class="label">${translate(this.hass, "wx_outside")}</span><b>${model.outside}</b></span>` : nothing}
        ${model.inside ? html`<span class="place"><span class="label">${model.inside.name}</span><b>${model.inside.value}</b></span>` : nothing}
        <span aria-hidden="true">${this._open ? "▴" : "▾"}</span>
        ${model.condition ? html`<span class="condition">${model.condition}</span>` : nothing}
      </button>
      ${more
        ? html`<div class="body">
            ${model.details.length ? html`<span>${model.details.join(" · ")}</span>` : nothing}
            ${hours.length
              ? html`<ol>
                  ${hours.map((h) => html`<li><span class="label">${h.time}</span><span role="img" aria-label=${h.condition ?? nothing}>${h.icon}</span><b>${h.temperature}</b></li>`)}
                </ol>`
              : nothing}
            ${model.source ? html`<span class="label source">${model.source}</span>` : nothing}
          </div>`
        : nothing}
    </section>`;
  }

  static styles = [
    tokens,
    css`
      :host {
        position: absolute;
        max-width: min(280px, calc(100% - 24px));
      }
      section {
        border: 1px solid var(--fp3d-line);
        border-radius: 14px;
        background: var(--fp3d-chrome-solid, var(--fp3d-chrome));
        color: var(--fp3d-text);
        box-shadow: var(--fp3d-shadow);
        font-size: 13px;
      }
      .head {
        display: grid;
        grid-template-columns: repeat(4, auto);
        justify-content: start;
        align-items: center;
        gap: 2px 12px;
        width: 100%;
        min-height: 40px;
        padding: 7px 12px;
        border: 0;
        border-radius: inherit;
        background: none;
        color: inherit;
        font: inherit;
        text-align: start;
        cursor: pointer;
      }
      .head:focus-visible {
        outline: 2px solid var(--fp3d-accent);
        outline-offset: -2px;
      }
      .icon {
        font-size: 24px;
        line-height: 1;
      }
      .place {
        display: grid;
        line-height: 1.15;
      }
      .place b {
        font-size: 18px;
      }
      .label {
        color: var(--fp3d-muted);
        font-size: 11px;
      }
      .condition {
        grid-column: 1 / -1;
      }
      .body {
        display: grid;
        gap: 8px;
        padding: 0 12px 10px;
      }
      ol {
        display: flex;
        justify-content: space-between;
        gap: 10px;
        margin: 0;
        padding: 8px 0 0;
        border-top: 1px solid var(--fp3d-line);
        list-style: none;
      }
      li {
        display: grid;
        gap: 2px;
        justify-items: center;
        white-space: nowrap;
      }
    `,
  ];
}

if (!customElements.get("fp3d-weather-panel")) customElements.define("fp3d-weather-panel", Fp3dWeatherPanel);
