import type { ComponentPropsWithRef } from "react";

export type ButtonVariant = "primary" | "secondary";

export interface ButtonProps extends Omit<ComponentPropsWithRef<"button">, "type" | "style"> {
  variant?: ButtonVariant;
  type?: "button" | "submit";
}

export function Button({ variant = "primary", type = "button", className, ...rest }: ButtonProps) {
  const classes = ["hh-button", `hh-button--${variant}`, className].filter(Boolean).join(" ");
  return <button type={type} className={classes} {...rest} />;
}
