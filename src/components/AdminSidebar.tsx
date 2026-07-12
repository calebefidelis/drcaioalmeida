import { Link, useRouterState, useNavigate } from "@tanstack/react-router";
import { LayoutDashboard, Users, CalendarDays, DollarSign, Package, MessageSquare, Stethoscope, Clock, LogOut } from "lucide-react";
import {
  Sidebar, SidebarContent, SidebarGroup, SidebarGroupContent,
  SidebarGroupLabel, SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarFooter,
} from "@/components/ui/sidebar";
import { supabase } from "@/integrations/supabase/client";
import logo from "@/assets/logo-caio.png";

const items = [
  { title: "Dashboard", url: "/admin" as const, icon: LayoutDashboard, exact: true },
  { title: "Pacientes", url: "/admin/pacientes" as const, icon: Users, exact: false },
  { title: "Agenda", url: "/admin/agenda" as const, icon: CalendarDays, exact: false },
  { title: "Financeiro", url: "/admin/financeiro" as const, icon: DollarSign, exact: false },
  { title: "Estoque", url: "/admin/estoque" as const, icon: Package, exact: false },
  { title: "Mensagens", url: "/admin/mensagens" as const, icon: MessageSquare, exact: false },
  { title: "Serviços", url: "/admin/servicos" as const, icon: Stethoscope, exact: false },
  { title: "Horários", url: "/admin/horarios" as const, icon: Clock, exact: false },
];

export function AdminSidebar() {
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  };

  return (
    <Sidebar collapsible="icon">
      <SidebarContent>
        <div className="flex items-center gap-2 px-3 py-4">
          <img src={logo} alt="" width={32} height={32} className="h-8 w-8 rounded-full bg-primary p-0.5" />
          <span className="font-serif text-sm">Dr. Caio</span>
        </div>
        <SidebarGroup>
          <SidebarGroupLabel>Painel</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {items.map((item) => {
                const active = item.exact ? pathname === item.url : pathname.startsWith(item.url);
                return (
                  <SidebarMenuItem key={item.url}>
                    <SidebarMenuButton asChild isActive={active}>
                      <Link to={item.url} className="flex items-center gap-2">
                        <item.icon className="h-4 w-4" />
                        <span>{item.title}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton onClick={handleSignOut}>
              <LogOut className="h-4 w-4" />
              <span>Sair</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
