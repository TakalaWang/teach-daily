import { ArrowRight, ChevronDown, Timer } from "lucide-react";
import SmoothButton from "./smoothui/smooth-button";
import RevealText from "./smoothui/reveal-text";
import "./welcome.css";

function StudyIllustration() {
  return (
    <svg
      className="study-art"
      viewBox="0 0 360 242"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="cover" x1="0" y1="0" x2=".8" y2="1">
          <stop stopColor="#d6ffae" />
          <stop offset="1" stopColor="#6ce1a6" />
        </linearGradient>
        <linearGradient id="pen" x1="0" y1="0" x2="1" y2="0">
          <stop stopColor="#ffdc81" />
          <stop offset=".65" stopColor="#ffda74" />
          <stop offset=".66" stopColor="#efa951" />
        </linearGradient>
        <radialGradient id="mist">
          <stop stopColor="#86e9a8" stopOpacity=".4" />
          <stop offset="1" stopColor="#86e9a8" stopOpacity="0" />
        </radialGradient>
        <path id="gleam" d="M0-13Q1-1 11 0Q1 1 0 13Q-1 1-11 0Q-1-1 0-13Z" />
      </defs>
      <ellipse cx="179" cy="128" rx="173" ry="113" fill="url(#mist)" />
      <ellipse cx="179" cy="221" rx="74" ry="7" fill="#247949" opacity=".11" />
      <g
        stroke="#164c39"
        strokeLinejoin="round"
        strokeLinecap="round"
        strokeWidth="2.6"
      >
        <g className="float-book">
          <g transform="rotate(-10 181 125)">
            <rect
              x="122"
              y="54"
              width="121"
              height="147"
              rx="16"
              fill="#23835b"
            />
            <rect
              x="116"
              y="48"
              width="122"
              height="148"
              rx="16"
              fill="#fffef2"
            />
            <path d="M209 186v28l9-6 9 6v-28" fill="#ffc965" />
            <rect
              x="112"
              y="38"
              width="123"
              height="150"
              rx="16"
              fill="url(#cover)"
            />
            <path d="M134 39v148" stroke="#309260" strokeWidth="2" />
            {[62, 88, 114, 140, 166].map((y) => (
              <g key={y}>
                <circle cx="121" cy={y} r="3.3" fill="#265441" stroke="none" />
                <path d={`M120 ${y}q-21 3-19-7 1-6 11-6`} strokeWidth="3.5" />
              </g>
            ))}
            <rect
              x="153"
              y="58"
              width="65"
              height="32"
              rx="7"
              fill="#fffef2"
              strokeWidth="2"
            />
            <path d="M165 70h41m-41 9h25" strokeWidth="2.4" />
            <g fill="#144735" stroke="none">
              <ellipse cx="161" cy="119" rx="4" ry="6" />
              <ellipse cx="207" cy="119" rx="4" ry="6" />
              <ellipse cx="155" cy="130" rx="8" ry="4" fill="#ffaf88" />
              <ellipse cx="212" cy="130" rx="8" ry="4" fill="#ffaf88" />
            </g>
            <path d="M176 126q8 11 16 0" strokeWidth="3.4" />
            <path d="M145 167h13l4 5 10-13" stroke="#fff" strokeWidth="4" />
          </g>
        </g>
        <g className="float-pencil">
          <g transform="translate(294 70) rotate(26)">
            <rect width="22" height="100" rx="8" fill="#ffb9b3" />
            <path d="M0 17h22v81l-11 25L0 98Z" fill="url(#pen)" />
            <path d="M0 98l5-4 6 4 6-4 5 4-11 25Z" fill="#fff0cd" />
            <path d="M7 114h8l-4 9Z" fill="#164c39" />
            <rect x="-1" y="15" width="24" height="10" rx="2" fill="#fffef2" />
            <path d="M6 35v36" stroke="#fff2bf" />
          </g>
        </g>
        <g className="float-card">
          <g transform="translate(39 95)rotate(13)">
            <rect x="3" y="4" width="53" height="53" rx="13" fill="#60c996" />
            <rect width="53" height="53" rx="13" fill="#fffef6" />
            <path d="M14 27l9 9 16-20" stroke="#269562" strokeWidth="6" />
          </g>
        </g>
        <g className="float-spark" strokeWidth="1.8">
          <use
            href="#gleam"
            transform="translate(69 53) scale(1.15)"
            fill="#ffda67"
          />
          <use
            href="#gleam"
            transform="translate(272 39) scale(.78)"
            fill="#fff"
          />
          <use href="#gleam" transform="translate(285 199)" fill="#ffda67" />
          <use
            href="#gleam"
            transform="translate(71 188) scale(.66)"
            fill="#a0e7bb"
          />
        </g>
        <path
          d="M121 35l-7-10m18 5-1-12m-21 27-10-5"
          stroke="#4db97a"
          strokeWidth="3"
        />
        <path
          d="M42 173c-22-6-26 21-9 17 15-3 2-30-14-21m290-36q28-5 21-25"
          strokeDasharray="3 6"
          stroke="#6ab888"
          strokeWidth="2"
        />
      </g>
    </svg>
  );
}

export function Welcome({
  start,
  configure,
  exam,
  scope,
  resume,
}: {
  start: () => void;
  configure: () => void;
  exam: () => void;
  scope: string;
  resume: boolean;
}) {
  return (
    <section className="landing">
      <StudyIllustration />
      <h1>
        <RevealText>{resume ? "接著上次的進度" : "今天想練什麼？"}</RevealText>
      </h1>
      <button className="pick-scope" onClick={configure}>
        {scope}
        <ChevronDown />
      </button>
      <SmoothButton variant="solid" className="launch" onClick={start}>
        {resume ? "繼續練習" : "開始練習"} <ArrowRight />
      </SmoothButton>
      <SmoothButton variant="outline" className="mock-link" onClick={exam}>
        <Timer />
        模擬考
      </SmoothButton>
    </section>
  );
}
