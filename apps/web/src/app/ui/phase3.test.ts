import { createElement as h } from "react";
import { renderToStaticMarkup as render } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { LobbyReadyLeave, LobbyStartButton, LobbyReadinessNotice } from "../online/LobbyActions";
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

  it("renders an accessible invite trigger and no hidden clipboard/QR announcement before opening", () => {
    const props = { code: "ABCD12", invitePath: "/rooms/ABCD12", maxSeats: 6, players: [],
      visibility: "public" as const, children: null };
    const markup = render(h(WaitingRoom, props));
    expect(markup).toContain('aria-haspopup="dialog"');
    expect(markup).toContain("Invite friends");
    expect(markup).not.toContain('Generating QR code');
    expect(markup).not.toContain('role="status"');
    const quiet = render(h(WaitingRoom, { ...props, hideEmptyNotice: true }));
    expect(quiet).not.toContain('role="status"');
    expect(quiet).toContain("PUBLIC ROOM");
  });

  it("shares the host exemption and start button semantics", () => {
    const props={self:{ready:false},disabled:false,onReady:vi.fn(),onLeave:vi.fn()};
    expect(render(h(LobbyReadyLeave,{...props,host:true}))).not.toContain('>Ready</button>');
    expect(render(h(LobbyReadyLeave,{...props,host:false}))).toContain('>Ready</button>');
    expect(render(h(LobbyStartButton,{host:false,canStart:true,disabled:false,onStart:vi.fn()}))).toBe("");
    expect(render(h(LobbyStartButton,{host:true,canStart:false,disabled:false,onStart:vi.fn()}))).toContain('disabled=""');
  });
  it("explains shared start readiness without requiring the host to ready", () => {
    const ready={host:true,connected:true,busy:false,enough:true,withinCapacity:true,ready:true,minSeats:2};
    expect(render(h(LobbyReadinessNotice,ready))).toBe("");
    expect(render(h(LobbyReadinessNotice,{...ready,host:false}))).toContain("Waiting for the host.");
    expect(render(h(LobbyReadinessNotice,{...ready,enough:false}))).toContain("At least 2 players");
    expect(render(h(LobbyReadinessNotice,{...ready,ready:false}))).toContain("guests to be ready");
    expect(render(h(LobbyReadinessNotice,{...ready,connected:false,busy:true,language:"vi"}))).toContain("Kết nối lại để tiếp tục.");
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
    expect(markup).toContain('<button type="button">View board</button>');
    expect(markup).toContain('<button type="button" class="vr-primary" disabled="">Play again</button>');
    expect(markup).toContain('role="status">Rematch is not available right now.</p>');
  });
});
