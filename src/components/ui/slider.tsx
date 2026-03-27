import React from "react";

type SliderProps = {
  value?: number[];
  min?: number;
  max?: number;
  step?: number;
  className?: string;
  onValueChange?: (value: number[]) => void;
};

export function Slider({
  value = [0],
  min = 0,
  max = 100,
  step = 1,
  onValueChange = () => {},
  className = ""
}: SliderProps) {
  return (
    <input
      type="range"
      className={`w-full cursor-pointer ${className}`.trim()}
      value={value[0] ?? 0}
      min={min}
      max={max}
      step={step}
      onChange={(e) => onValueChange([Number(e.target.value)])}
    />
  );
}
