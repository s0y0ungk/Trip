function Cloud({ className, tone = "white" }) {
  return <span className={`cloud-shape cloud-${tone}${className ? ` ${className}` : ""}`} aria-hidden="true" />;
}

export default Cloud;
