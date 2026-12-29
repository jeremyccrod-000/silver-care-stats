(function (global) {
  "use strict";

  const FALLBACK_DATA = [
    { code: "TW", name: "🇹🇼 台灣", elderlyPct: 20.8, nursesPer1k: 8.3, ltcWorkersPer100: 3.1, ltcGdpPct: 0.55, fund: "稅收制（長照基金）", asOf: "2025–2026", note: "居家與日照普及快，自負額低，需持續補強重症與機構人力。" },
    { code: "JP", name: "🇯🇵 日本", elderlyPct: 29.3, nursesPer1k: 12.1, ltcWorkersPer100: 5.8, ltcGdpPct: 2.1, fund: "介護保險制", asOf: "2025 年度", note: "制度成熟、輔具與科技導入早，依所得自負 10%～30%。" },
    { code: "KR", name: "🇰🇷 韓國", elderlyPct: 20.3, nursesPer1k: 9.1, ltcWorkersPer100: 4.5, ltcGdpPct: 1.2, fund: "長期療養保險制", asOf: "2025 年度", note: "高齡化速度極快，近年強化照服員薪資與機構評鑑。" },
    { code: "DE", name: "🇩🇪 德國", elderlyPct: 22.8, nursesPer1k: 12.0, ltcWorkersPer100: 5.2, ltcGdpPct: 2.3, fund: "長期照護保險制", asOf: "2025 年度", note: "現金給付與實物服務雙軌，家屬彈性高。" },
    { code: "SE", name: "🇸🇪 瑞典", elderlyPct: 20.6, nursesPer1k: 10.8, ltcWorkersPer100: 12.4, ltcGdpPct: 3.4, fund: "高稅收公共福利制", asOf: "2025 年度", note: "在地老化與人力配置密度高，地方政府主責。" },
    { code: "US", name: "🇺🇸 美國", elderlyPct: 18.0, nursesPer1k: 12.0, ltcWorkersPer100: 4.9, ltcGdpPct: 1.3, fund: "商業保險＋Medicaid", asOf: "2025 年度", note: "薪資與專業分工高，但一般家庭自費負擔重。" }
  ];

  class SilverCareSDK {
    constructor(options = {}) {
      this.dataUrl = options.dataUrl || "./data.json";
      this.countries = Array.isArray(options.initialData) ? [...options.initialData] : [...FALLBACK_DATA];
      this.lastUpdated = options.lastUpdated || "2026-12-29";
      this.mode = "fallback";
    }

    async load(forceFresh = false) {
      const url = forceFresh ? `${this.dataUrl}?t=${Date.now()}` : this.dataUrl;
      try {
        const res = await fetch(url, { cache: forceFresh ? "no-store" : "default" });
        if (!res.ok) throw new Error("HTTP " + res.status);
        const json = await res.json();
        if (Array.isArray(json.countries) && json.countries.length > 0) {
          this.countries = json.countries;
          this.lastUpdated = json.lastUpdated || this.lastUpdated;
          this.mode = "json";
        }
      } catch (_err) {
        this.countries = [...FALLBACK_DATA];
        this.mode = "fallback";
      }
      return this.getMeta();
    }

    getMeta() {
      return {
        version: "1.0.0",
        count: this.countries.length,
        lastUpdated: this.lastUpdated,
        mode: this.mode
      };
    }

    listCountries(sortBy = "elderlyPct", desc = true) {
      const copy = [...this.countries];
      copy.sort((a, b) => {
        const av = Number(a[sortBy] ?? 0);
        const bv = Number(b[sortBy] ?? 0);
        return desc ? bv - av : av - bv;
      });
      return copy;
    }

    getCountry(code) {
      return this.countries.find((c) => c.code === code) || this.countries[0] || null;
    }

    compare(codeA, codeB) {
      const a = this.getCountry(codeA);
      const b = this.getCountry(codeB);
      if (!a || !b) return null;
      const nurseDiff = Number((a.nursesPer1k - b.nursesPer1k).toFixed(1));
      const elderlyDiff = Number((a.elderlyPct - b.elderlyPct).toFixed(1));
      const isSame = a.code === b.code;
      const summary = isSame
        ? `兩側皆為 ${a.name}（65+ ${a.elderlyPct}%、護理師 ${a.nursesPer1k}/千人、財源 ${a.fund}）。`
        : `${a.name} 每千人護理師比 ${b.name} ${nurseDiff >= 0 ? "多" : "少"} ${Math.abs(nurseDiff)} 人；高齡佔比相差 ${Math.abs(elderlyDiff)} 個百分點。`;
      return { a, b, isSame, nurseDiff, elderlyDiff, summary };
    }

    toCSV(sortBy = "elderlyPct") {
      const rows = this.listCountries(sortBy, true);
      const headers = ["國家", "65+佔比(%)", "護理師/千人", "照服員/百長者", "長照佔GDP(%)", "財源", "統計基準"];
      const lines = [
        headers.join(","),
        ...rows.map((d) => [d.name, d.elderlyPct, d.nursesPer1k, d.ltcWorkersPer100, d.ltcGdpPct, d.fund, d.asOf || "2025"]
          .map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","))
      ];
      return "\uFEFF" + lines.join("\n");
    }
  }

  global.SilverCareSDK = SilverCareSDK;
})(window);