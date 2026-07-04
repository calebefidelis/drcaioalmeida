import { useState, type ReactNode } from "react";
import { motion, AnimatePresence, useScroll, useMotionValueEvent } from "motion/react";
import { Link } from "@tanstack/react-router";
import { Home, Stethoscope, Sparkles, Phone, ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

export type NavItem = { name: string; link: string; icon?: ReactNode };

interface FloatingNavProps {
  navItems: NavItem[];
  className?: string;
  ctaLabel?: string;
  ctaTo?: string;
}

export function FloatingNav({ navItems, className, ctaLabel = "Agendar", ctaTo = "/agendar" }: FloatingNavProps) {
  const { scrollY } = useScroll();
  const [visible, setVisible] = useState(false);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  useMotionValueEvent(scrollY, "change", (current) => {
    const previous = scrollY.getPrevious() ?? 0;
    const diff = current - previous;
    if (current < 80) setVisible(false);
    else if (diff < -5) setVisible(true);
    else if (diff > 5) setVisible(false);
  });

  return (
    <AnimatePresence mode="wait">
      {visible && (
        <motion.div
          initial={{ opacity: 0, y: -60 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -60 }}
          transition={{ duration: 0.25, ease: "easeOut" }}
          className={cn(
            "floating-nav-glass fixed inset-x-0 top-4 z-50 mx-auto flex max-w-fit items-center gap-2 rounded-full px-3 py-2 sm:gap-4 sm:px-4",
            className,
          )}
        >
          {navItems.map((item, idx) => {
            const isAnchor = item.link.startsWith("#");
            const inner = (
              <>
                {item.icon && <span className="hidden sm:inline-flex">{item.icon}</span>}
                <span>{item.name}</span>
                {hoveredIndex === idx && (
                  <motion.span
                    layoutId="floating-nav-underline"
                    className="absolute inset-x-2 -bottom-px h-px bg-gradient-to-r from-transparent via-secondary to-transparent"
                  />
                )}
              </>
            );
            const cls =
              "relative flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium text-accent/70 transition-colors duration-300 hover:text-accent";
            return isAnchor ? (
              <a
                key={item.name}
                href={item.link}
                onMouseEnter={() => setHoveredIndex(idx)}
                onMouseLeave={() => setHoveredIndex(null)}
                className={cls}
              >
                {inner}
              </a>
            ) : (
              <Link
                key={item.name}
                to={item.link}
                onMouseEnter={() => setHoveredIndex(idx)}
                onMouseLeave={() => setHoveredIndex(null)}
                className={cls}
              >
                {inner}
              </Link>
            );
          })}

          <Link
            to={ctaTo}
            className="group ml-1 inline-flex items-center gap-2 rounded-full bg-secondary px-4 py-1.5 text-sm font-semibold text-primary shadow-[var(--shadow-glow)] transition-transform duration-300 hover:scale-[1.03]"
          >
            {ctaLabel}
            <ArrowRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-0.5" />
          </Link>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export const defaultNavItems: NavItem[] = [
  { name: "Início", link: "#top", icon: <Home className="h-4 w-4" /> },
  { name: "Sobre", link: "#sobre", icon: <Sparkles className="h-4 w-4" /> },
  { name: "Serviços", link: "#servicos", icon: <Stethoscope className="h-4 w-4" /> },
  { name: "Contato", link: "#contato", icon: <Phone className="h-4 w-4" /> },
];

export default FloatingNav;