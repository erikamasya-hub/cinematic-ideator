import { useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";

export function useDataCache(userId: string | undefined) {
  const queryClient = useQueryClient();

  const characters = useQuery({
    queryKey: ["characters"],
    queryFn: () => api.getCharacters(),
    enabled: !!userId,
    staleTime: 10 * 60 * 1000,
  });

  const templates = useQuery({
    queryKey: ["templates"],
    queryFn: () => api.getTemplates(),
    enabled: !!userId,
    staleTime: 10 * 60 * 1000,
  });

  const dropdownCategories = useQuery({
    queryKey: ["dropdown_categories"],
    queryFn: () => api.getDropdowns(),
    enabled: !!userId,
    staleTime: 10 * 60 * 1000,
  });

  const projects = useQuery({
    queryKey: ["projects"],
    queryFn: () => api.getProjects(),
    enabled: !!userId,
    staleTime: 5 * 60 * 1000,
  });

  return {
    characters,
    templates,
    dropdownCategories,
    projects,
    invalidate: (key: string) => queryClient.invalidateQueries({ queryKey: [key] }),
  };
}
