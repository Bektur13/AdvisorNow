import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { COLLEGES } from "@/data/colleges";

export default function Home() {
  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle className="text-xl">Welcome to AdvisorNow</CardTitle>
        <CardDescription>
          Now available for {COLLEGES.map((c) => c.name).join(", ")} students.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <Button asChild size="lg" className="w-full">
          <Link href="/sign-up">
            Get started <ArrowRight />
          </Link>
        </Button>
        <Button asChild size="lg" variant="outline" className="w-full">
          <Link href="/sign-in">I already have an account</Link>
        </Button>
      </CardContent>
    </Card>
  );
}
