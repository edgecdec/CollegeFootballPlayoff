"use client";
import { useState } from "react";
import {
  AppBar, Toolbar, Typography, Button, Box, IconButton, Tooltip, Drawer, List, ListItemButton, ListItemText, Divider,
  ListSubheader,
} from "@mui/material";
import { DarkMode, LightMode, Menu as MenuIcon } from "@mui/icons-material";
import { useAuth } from "@/hooks/useAuth";
import { useThemeMode } from "@/hooks/useThemeMode";

const NAV_LINKS = [
  { label: "My Bracket", href: "/bracket" },
  { label: "Leaderboard", href: "/leaderboard" },
  { label: "Pools", href: "/groups" },
] as const;

const OTHER_SITES = [
  { label: "World Cup Predictions", href: "https://worldcup.edgecdec.com" },
  { label: "March Madness", href: "https://marchmadness.edgecdec.com" },
] as const;

const DRAWER_WIDTH = 260;

export default function Navbar() {
  const { user, logout } = useAuth();
  const { mode, toggle } = useThemeMode();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    window.location.href = "/";
  };

  const themeTooltip = mode === "dark" ? "Switch to light mode" : "Switch to dark mode";
  const themeButton = (
    <Tooltip title={themeTooltip}>
      <IconButton color="inherit" onClick={toggle} size="small" aria-label={themeTooltip}>
        {mode === "dark" ? <LightMode /> : <DarkMode />}
      </IconButton>
    </Tooltip>
  );

  return (
    <>
      <AppBar position="static">
        <Toolbar>
          <Typography variant="h6" component="a" href="/" sx={{ flexGrow: 1, color: "inherit" }}>
            🏈 CFP Bracket Picker
          </Typography>
          <Box sx={{ display: { xs: "none", md: "flex" }, gap: 1, alignItems: "center" }}>
            {user && NAV_LINKS.map((l) => <Button key={l.href} color="inherit" href={l.href}>{l.label}</Button>)}
            {user?.is_admin && <Button color="warning" href="/admin">Admin</Button>}
            {themeButton}
            {user ? (
              <>
                <Typography variant="body2" sx={{ mx: 1 }}>{user.username}</Typography>
                <Button color="inherit" onClick={handleLogout} size="small">Logout</Button>
              </>
            ) : (
              <Button color="inherit" href="/" size="small">Login</Button>
            )}
            <IconButton color="inherit" onClick={() => setDrawerOpen(true)} aria-label="More" size="small">
              <MenuIcon />
            </IconButton>
          </Box>
          <Box sx={{ display: { xs: "flex", md: "none" }, alignItems: "center" }}>
            {themeButton}
            <IconButton color="inherit" onClick={() => setDrawerOpen(true)} aria-label="Open navigation menu">
              <MenuIcon />
            </IconButton>
          </Box>
        </Toolbar>
      </AppBar>

      <Drawer anchor="right" open={drawerOpen} onClose={() => setDrawerOpen(false)}>
        <Box sx={{ width: DRAWER_WIDTH }} role="navigation" onClick={() => setDrawerOpen(false)}>
          <List>
            {user && NAV_LINKS.map((l) => (
              <ListItemButton key={l.href} component="a" href={l.href}>
                <ListItemText primary={l.label} />
              </ListItemButton>
            ))}
            {user?.is_admin && (
              <ListItemButton component="a" href="/admin">
                <ListItemText primary="Admin" sx={{ color: "warning.main" }} />
              </ListItemButton>
            )}
            <Divider />
            {user ? (
              <ListItemButton onClick={handleLogout}><ListItemText primary={`Logout (${user.username})`} /></ListItemButton>
            ) : (
              <ListItemButton component="a" href="/"><ListItemText primary="Login" /></ListItemButton>
            )}
            <Divider />
            <ListSubheader>Other predictions</ListSubheader>
            {OTHER_SITES.map((s) => (
              <ListItemButton key={s.href} component="a" href={s.href} target="_blank" rel="noopener noreferrer">
                <ListItemText primary={s.label} />
              </ListItemButton>
            ))}
          </List>
        </Box>
      </Drawer>
    </>
  );
}
