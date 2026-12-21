import { createElement as h } from "react";
import { renderToStaticMarkup as render } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { WaitingRoom } from "../online/WaitingRoom";
import { MatchResults, ResultsActions } from "./MatchResults";

describe("shared Phase 3 views", () => {
  it("preserves offline precedence, capacity, game role and action slots", () => {
    const markup = render(h(WaitingRoom, {
      code: "AA11BB22", invitePath: "/games/mosaic/online/AA11BB22", maxSeats: 4,
      players: [
        { id: "a", name: "Avery", role: "Host", self: true, ready: true, connected: true },
        { id: "b", name: "Bao", role: "Expert Bot", self: false, ready: true, connected: false,
          actions: h("button", { disabled: true }, "Remove") },
        { id: "c", name: "Cam", role: "Player", self: false, ready: false, connected: true },
      ],
      children: h("button", null, "Start match"),
    }));
    expect(markup).toContain("PRIVATE ROOM");
    expect(markup).toContain("Players · 3/4");
    expect(markup).toContain("Avery (you)");
    expect(markup).toContain("bgh-member-status--ready");
    expect(markup).toContain('bgh-member-status--offline">Offline');
    expect(markup).toContain('bgh-member-status--waiting">Not ready');
    expect(markup).toContain('<button disabled="">Remove</button>');
    expect(markup).toContain('<button>Start match</button>');
  });

  it("retains optional initial clipboard status and public room label", () => {
    const props = { code: "ABCD12", invitePath: "/rooms/ABCD12", maxSeats: 6, players: [],
      visibility: "public" as const, children: null };
    expect(render(h(WaitingRoom, props))).toContain('<p role="status"></p>');
    const quiet = render(h(WaitingRoom, { ...props, hideEmptyNotice: true }));
    expect(quiet).not.toContain('role="status"');
    expect(quiet).toContain("PUBLIC ROOM");
  });

  it("keeps accessible modal and inline result variants", () => {
    const legalModal = render(h(MatchResults, {
      className: "dsa-result-modal", modal: true, labelledBy: "dsa-result-title", children: "Score",
    }));
    expect(legalModal).toContain('role="dialog" aria-modal="true" aria-labelledby="dsa-result-title"');
    const railModal = render(h(MatchResults, {
      className: "vr-results", modal: true, label: "Final results", children: "Score",
    }));
    expect(railModal).toContain('aria-label="Final results"');
    const splInline = render(h(MatchResults, { className: "spl-end", children: "Score" }));
    expect(splInline).toBe('<section class="spl-end">Score</section>');
  });

  it("keeps View board available when the current player cannot rematch", () => {
    const markup = render(h(ResultsActions, {
      className: "vr-results-actions", replayClass: "vr-primary", replayDisabled: true,
      onViewBoard: vi.fn(), onPlayAgain: vi.fn(),
    }));
    expect(markup).toContain('<button>View board</button>');
    expect(markup).toContain('<button class="vr-primary" disabled="">Play again</button>');
  });
});
