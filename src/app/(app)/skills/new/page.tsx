import SkillForm from "@/components/SkillForm";
import { createSkill } from "../actions";

export default function NewSkillPage() {
  return (
    <div>
      <h1 className="mb-6 text-2xl font-semibold">Nova Skill Comercial</h1>
      <SkillForm action={createSkill} submitLabel="Criar Skill" />
    </div>
  );
}
