'use client';

import { Check, ChevronsUpDown, Loader2, Plus, MapPin } from 'lucide-react';
import * as React from 'react';

import { Button } from '@/components/ui/button';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { useDebounce } from '@/hooks/use-debounce';
import { cn } from '@/lib/utils';

import { useSites } from '../api/get-sites';

import { SiteFormModal } from './site-form-modal';

interface SiteSelectorProps {
  value?: number | null;
  onChange: (value: number | null) => void;
  placeholder?: string;
  className?: string;
}

export const SiteSelector = ({
  value,
  onChange,
  placeholder = 'Sélectionnez un site...',
  className,
}: SiteSelectorProps) => {
  const [open, setOpen] = React.useState(false);
  const [search, setSearch] = React.useState('');
  const [showCreateModal, setShowCreateModal] = React.useState(false);

  // L'input reste synchrone, mais la requête API attend 300ms sans frappe
  const debouncedSearch = useDebounce(search);

  // Fetch sites based on search
  const { data, isLoading } = useSites({
    params: { search: debouncedSearch || undefined, limit: 10 },
  });

  const sites = data?.results ?? [];
  const selectedSite = sites.find((site) => site.id === value);

  return (
    <>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="outline"
            role="combobox"
            aria-expanded={open}
            className={cn('w-full justify-between', className)}
          >
            <div className="flex items-center gap-2 truncate">
              <MapPin className="size-4 shrink-0 text-muted-foreground" />
              <span className="truncate">
                {selectedSite ? selectedSite.libelle : placeholder}
              </span>
            </div>
            {isLoading ? (
              <Loader2 className="size-4 shrink-0 animate-spin opacity-50" />
            ) : (
              <ChevronsUpDown className="ml-2 size-4 shrink-0 opacity-50" />
            )}
          </Button>
        </PopoverTrigger>
        <PopoverContent
          // La liste qui se referme recouvre encore le formulaire : sans cela, un
          // clic rapide sur « Créer » retombe sur le site choisi et l'efface.
          className="w-[var(--radix-popover-trigger-width)] p-0 data-[state=closed]:!pointer-events-none"
          align="start"
          portal={false}
        >
          <Command shouldFilter={false}>
            <CommandInput
              placeholder="Rechercher un site..."
              value={search}
              onValueChange={setSearch}
            />
            <CommandList>
              <CommandEmpty>
                <p className="p-4 text-center text-sm">Aucun site trouvé.</p>
                <Button
                  type="button"
                  variant="ghost"
                  className="w-full justify-start rounded-none border-t px-4 py-2 text-primary"
                  onClick={() => {
                    setShowCreateModal(true);
                    setOpen(false);
                  }}
                >
                  <Plus className="mr-2 size-4" />
                  Créer &quot;{search}&quot;
                </Button>
              </CommandEmpty>
              <CommandGroup>
                {sites.map((site) => (
                  <CommandItem
                    key={site.id}
                    value={String(site.id)}
                    onSelect={() => {
                      onChange(site.id === value ? null : (site.id ?? null));
                      setOpen(false);
                    }}
                  >
                    <Check
                      className={cn(
                        'mr-2 size-4',
                        value === site.id ? 'opacity-100' : 'opacity-0',
                      )}
                    />
                    <div className="flex flex-col">
                      <span>{site.libelle}</span>
                      <span className="text-xs text-muted-foreground">
                        {site.code}
                      </span>
                    </div>
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>

      <SiteFormModal open={showCreateModal} onOpenChange={setShowCreateModal} />
    </>
  );
};
