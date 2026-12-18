import { Avatar } from "@mui/material";
import type { Team } from "@/types";
import { teamLogoUrl } from "@/lib/bracketData";

const DEFAULT_SIZE = 28;

export default function TeamLogo({ team, size = DEFAULT_SIZE }: { team: Team; size?: number }) {
  return (
    <Avatar
      src={teamLogoUrl(team)}
      alt=""
      variant="square"
      sx={{ width: size, height: size, bgcolor: "transparent", fontSize: size / 2.5, color: "text.secondary" }}
      slotProps={{ img: { loading: "lazy", referrerPolicy: "no-referrer" } }}
    >
      {team.abbreviation}
    </Avatar>
  );
}
