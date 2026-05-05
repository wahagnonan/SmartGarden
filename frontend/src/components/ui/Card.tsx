import { ReactNode } from "react";

interface CardProps {
  children: ReactNode;
  title?: string;
  actions?: ReactNode;
  className?: string;
}

export function Card({ children, title, actions, className = "" }: CardProps) {
  return (
    <div className={`card bg-base-100 shadow-sm border border-base-200 ${className}`}>
      {title && (
        <div className="card-body">
          <h2 className="card-title">{title}</h2>
          {children}
          {actions && <div className="card-actions justify-end">{actions}</div>}
        </div>
      )}
      {!title && <div className="card-body">{children}</div>}
    </div>
  );
}