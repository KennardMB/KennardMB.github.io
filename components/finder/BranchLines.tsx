"use client";

import {
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEventHandler,
  type ReactNode,
  type Ref,
} from "react";

export const BRANCH_INDENT = 40;
const TRUNK = 14;
const RADIUS = 10;
const LINE_END = BRANCH_INDENT - 8;

type Geometry = {
  height: number;
  rows: number[];
};

function branchPath(rowY: number, radius: number) {
  return `M ${TRUNK} ${rowY - radius} A ${radius} ${radius} 0 0 0 ${TRUNK + radius} ${rowY} H ${LINE_END}`;
}

function reachPath(rowY: number, radius: number) {
  return `M ${TRUNK} 0 V ${rowY - radius} A ${radius} ${radius} 0 0 0 ${TRUNK + radius} ${rowY} H ${LINE_END}`;
}

export type BranchGroupProps = {
  count: number;
  /** Sibling index that is selected or owns the selection. -1 = none. */
  activeIndex: number;
  /** Root is always shown; nested groups follow the parent fold. */
  shown: boolean;
  listRef?: Ref<HTMLUListElement>;
  role?: "tree" | "group";
  "aria-label"?: string;
  onKeyDown?: KeyboardEventHandler<HTMLUListElement>;
  children: (registerHead: (index: number) => (el: HTMLElement | null) => void) => ReactNode;
};

/**
 * BranchedMenu SVG trunk, elbows, and accent reach (React Bits).
 * Measures each head so nested open folders still curve into the row.
 * Uses pathLength={1} so dash animation stays stable when Y updates mid-fold.
 */
export function BranchGroup({
  count,
  activeIndex,
  shown,
  listRef,
  role = "group",
  "aria-label": ariaLabel,
  onKeyDown,
  children,
}: BranchGroupProps) {
  const treeRef = useRef<HTMLDivElement>(null);
  const heads = useRef<(HTMLElement | null)[]>([]);
  const [geom, setGeom] = useState<Geometry>({ height: 0, rows: [] });

  const registerHead = (index: number) => (el: HTMLElement | null) => {
    heads.current[index] = el;
  };

  useLayoutEffect(() => {
    const tree = treeRef.current;
    if (!tree) return;

    const measure = () => {
      const treeBox = tree.getBoundingClientRect();
      const rows = Array.from({ length: count }, (_, i) => {
        const el = heads.current[i];
        if (!el) return 0;
        const box = el.getBoundingClientRect();
        return box.top - treeBox.top + box.height / 2;
      });
      setGeom({ height: tree.scrollHeight, rows });
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(tree);
    return () => ro.disconnect();
  }, [count, shown, activeIndex]);

  const radius = RADIUS;
  const lastY = geom.rows.reduce((max, y) => Math.max(max, y), 0);
  const trunkEnd = lastY > 0 ? lastY - radius : 0;

  return (
    <div ref={treeRef} className="branched-menu__tree">
      <svg
        className="branched-menu__lines"
        width={BRANCH_INDENT}
        height={Math.max(geom.height, 1)}
        aria-hidden="true"
      >
        {trunkEnd > 0 ? (
          <path className="branched-menu__base" d={`M ${TRUNK} 0 V ${trunkEnd}`} />
        ) : null}
        {geom.rows.map((rowY, k) =>
          rowY > 0 ? (
            <path key={`b-${k}`} className="branched-menu__base" d={branchPath(rowY, radius)} />
          ) : null,
        )}
        {geom.rows.map((rowY, k) => {
          if (rowY <= 0) return null;
          const on = shown && k === activeIndex;
          return (
            <path
              key={`r-${k}`}
              className="branched-menu__reach"
              d={reachPath(rowY, radius)}
              pathLength={1}
              style={{
                strokeDasharray: 1,
                strokeDashoffset: on ? 0 : 1,
              }}
            />
          );
        })}
      </svg>
      <ul
        ref={listRef}
        className="branch"
        role={role}
        aria-label={ariaLabel}
        onKeyDown={onKeyDown}
      >
        {children(registerHead)}
      </ul>
    </div>
  );
}
