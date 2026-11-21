import { Badge } from "@/components/ui";

function CategoryStatusBadge({ status }: { status: boolean }) {
  if (status) {
    return <Badge variant="success">Activa</Badge>;
  }

  return (
    <Badge
      variant="outline"
      className="border-transparent bg-muted text-muted-foreground"
    >
      Inactiva
    </Badge>
  );
}

export { CategoryStatusBadge };
