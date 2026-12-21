import type { ReactNode } from "react";

type MatchResultsProps = {
  className: string;
  children: ReactNode;
} & (
  | { modal?: false }
  | { modal: true; label: string; labelledBy?: never }
  | { modal: true; label?: never; labelledBy: string }
);

export function MatchResults(props: MatchResultsProps) {
  return (
    <section className={props.className}
      role={props.modal ? "dialog" : undefined}
      aria-modal={props.modal ? true : undefined}
      aria-label={props.modal ? props.label : undefined}
      aria-labelledby={props.modal ? props.labelledBy : undefined}>
      {props.children}
    </section>
  );
}

export function ResultsActions({ className, onViewBoard, onPlayAgain, replayClass, replayDisabled }: {
  className: string;
  onViewBoard: () => void;
  onPlayAgain: () => void;
  replayClass?: string;
  replayDisabled?: boolean;
}) {
  return (
    <div className={className}>
      <button onClick={onViewBoard}>View board</button>
      <button className={replayClass} disabled={replayDisabled} onClick={onPlayAgain}>Play again</button>
    </div>
  );
}
