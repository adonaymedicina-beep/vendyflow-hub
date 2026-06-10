import robotImg from "@/assets/vendy-robot.png";

export function VendyRobot({ size = 150 }: { size?: number }) {
  return (
    <img
      src={robotImg}
      alt="Vendy IA"
      width={size}
      height={size}
      loading="lazy"
      style={{ width: size, height: size, objectFit: "contain" }}
      className="drop-shadow-[0_10px_25px_rgba(26,86,219,0.25)]"
    />
  );
}
