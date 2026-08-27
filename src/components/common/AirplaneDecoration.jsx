function AirplaneDecoration({ className }) {
  return (
    <div className={`airplane-decoration${className ? ` ${className}` : ""}`} aria-hidden="true">
      <svg
        className="airplane-decoration-path"
        viewBox="0 0 320 48"
        fill="none"
        preserveAspectRatio="none"
      >
        <path
          d="M4 40 C 90 6, 220 6, 296 16"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeDasharray="2 8"
          strokeLinecap="round"
        />
      </svg>
      <img
        className="airplane-decoration-plane"
        src="/images/airplane/airplane.png"
        alt=""
      />
    </div>
  );
}

export default AirplaneDecoration;
