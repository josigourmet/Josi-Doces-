import { useEffect, useState } from 'react';
import { Check, Minus, Plus, X } from 'lucide-react';
import { AcaiGroup, Product } from '../types/store';
import { formatBRL } from '../utils/pix';

interface FlavorModalProps {
  product: Product | null;
  acaiGroups: AcaiGroup[];
  onClose: () => void;
  onAddItems: (
    items: Array<{ nome: string; base: string; preco: number; qtd: number }>
  ) => void;
}

export function FlavorModal({
  product,
  acaiGroups,
  onClose,
  onAddItems,
}: FlavorModalProps) {
  // Per-flavor quantity map (used for qtdPorSabor and comboQtd)
  const [flavorCounts, setFlavorCounts] = useState<Record<string, number>>({});
  // Multi-select set (used for multi-flavor single item with +R$3 extra flavor, or Acai toppings)
  const [selectedSet, setSelectedSet] = useState<string[]>([]);

  useEffect(() => {
    setFlavorCounts({});
    setSelectedSet([]);
  }, [product?.id]);

  if (!product) return null;

  const sabores = product.sabores || [];
  const isAcai = Boolean(product.isAcai);
  const isCombo = Boolean(product.comboQtd);
  const isQtyPerFlavor = Boolean(product.qtdPorSabor) && !isCombo;

  const totalUnitsSelected = Object.values(flavorCounts).reduce(
    (sum, v) => sum + v,
    0
  );

  const handleToggleSelect = (item: string, maxLimit?: number) => {
    setSelectedSet((prev) => {
      if (prev.includes(item)) return prev.filter((x) => x !== item);
      if (maxLimit && prev.length >= maxLimit) return prev;
      return [...prev, item];
    });
  };

  const handleDeltaFlavor = (sabor: string, delta: number, maxTotal?: number) => {
    setFlavorCounts((prev) => {
      const current = prev[sabor] || 0;
      const next = Math.max(0, current + delta);
      if (maxTotal && delta > 0 && totalUnitsSelected >= maxTotal) {
        return prev;
      }
      return { ...prev, [sabor]: next };
    });
  };

  const handleConfirm = () => {
    if (isAcai) {
      const nomeCompleto =
        selectedSet.length > 0
          ? `${product.nome} (${selectedSet.join(' + ')})`
          : product.nome;
      onAddItems([
        {
          nome: nomeCompleto,
          base: product.nome,
          preco: product.preco,
          qtd: 1,
        },
      ]);
      onClose();
      return;
    }

    if (isCombo && product.comboQtd) {
      const chosenList: string[] = [];
      Object.entries(flavorCounts).forEach(([sab, qtd]) => {
        for (let i = 0; i < qtd; i++) chosenList.push(sab);
      });
      if (chosenList.length === 0) return;
      // Fill remaining slots with the first chosen flavor if less than comboQtd
      while (chosenList.length < product.comboQtd) {
        chosenList.push(chosenList[0]);
      }
      const unitPrice =
        Math.round((product.preco / product.comboQtd) * 100) / 100;
      const grouped: Record<string, number> = {};
      chosenList.slice(0, product.comboQtd).forEach((sab) => {
        grouped[sab] = (grouped[sab] || 0) + 1;
      });
      const itemsToAdd = Object.entries(grouped).map(([sab, qtd]) => ({
        nome: `${product.nome} (${sab})`,
        base: product.nome,
        preco: unitPrice,
        qtd,
      }));
      onAddItems(itemsToAdd);
      onClose();
      return;
    }

    if (isQtyPerFlavor) {
      const itemsToAdd = Object.entries(flavorCounts)
        .filter(([, qtd]) => qtd > 0)
        .map(([sab, qtd]) => ({
          nome: `${product.nome} (${sab})`,
          base: product.nome,
          preco: product.preco,
          qtd,
        }));
      if (itemsToAdd.length === 0) return;
      onAddItems(itemsToAdd);
      onClose();
      return;
    }

    // Standard multi-flavor selection (+R$ 3,00 per extra flavor)
    if (selectedSet.length === 0) return;
    const extraFee = selectedSet.length > 1 ? (selectedSet.length - 1) * 3 : 0;
    onAddItems([
      {
        nome: `${product.nome} (${selectedSet.join(' + ')})`,
        base: product.nome,
        preco: product.preco + extraFee,
        qtd: 1,
      },
    ]);
    onClose();
  };

  const canConfirm = isAcai
    ? true
    : isCombo || isQtyPerFlavor
      ? totalUnitsSelected > 0
      : selectedSet.length > 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#1A100C]/65 backdrop-blur-xs p-0 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-config-title"
        className="bg-[#FAF8F5] w-full sm:max-w-lg rounded-t-2xl sm:rounded-2xl border border-[#231712]/10 shadow-2xl max-h-[88vh] flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="px-6 py-4 bg-[#FFFFFF] border-b border-[#231712]/10 flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#B4690E]">
              {isAcai
                ? 'Monte seu copo · Até 4 adicionais inclusos'
                : isCombo
                  ? `Escolha até ${product.comboQtd} sabores para o combo`
                  : isQtyPerFlavor
                    ? `Defina a quantidade por sabor · ${formatBRL(product.preco)} cada`
                    : `Escolha um ou mais sabores · ${formatBRL(product.preco)}`}
            </p>
            <h3
              id="modal-config-title"
              className="font-display text-xl font-semibold text-[#231712] mt-0.5"
            >
              {product.nome}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar seleção"
            className="p-2 rounded-lg text-[#68554B] hover:text-[#231712] hover:bg-[#F3EDE6] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-5 flex-1">
          {/* Package Quick Buttons (e.g. Docinhos 10 un / 100 un) */}
          {product.pacotes && product.pacotes.length > 0 && (
            <div className="bg-[#FFFFFF] border border-[#231712]/10 rounded-xl p-4">
              <p className="text-xs font-semibold text-[#68554B] mb-2.5">
                Pacotes fechados com envio rápido
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                {product.pacotes.map((pack) => (
                  <button
                    key={pack.qtd}
                    type="button"
                    onClick={() => {
                      onAddItems([
                        {
                          nome: `${product.nome} (${pack.qtd} un)`,
                          base: `PACOTE:${product.nome}`,
                          preco: pack.preco,
                          qtd: 1,
                        },
                      ]);
                      onClose();
                    }}
                    className="px-3.5 py-2.5 rounded-lg border border-[#231712]/15 bg-[#FAF8F5] hover:border-[#B4690E] hover:bg-[#F3EDE6] text-left transition-colors cursor-pointer"
                  >
                    <span className="block text-sm font-semibold text-[#231712]">
                      Pacote {pack.qtd} un
                    </span>
                    <span className="block text-xs text-[#B4690E] font-semibold tabular-nums">
                      {formatBRL(pack.preco)}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Acai Add-ons Grouped List */}
          {isAcai && (
            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs font-medium text-[#68554B]">
                <span>Selecione até 4 adicionais sem custo extra</span>
                <span className="tabular-nums font-semibold text-[#231712]">
                  {selectedSet.length} / 4 selecionados
                </span>
              </div>
              {acaiGroups.map((group) => (
                <div key={group.titulo} className="space-y-2">
                  <h4 className="text-xs font-semibold text-[#68554B]">
                    {group.titulo}
                  </h4>
                  <div className="grid grid-cols-2 gap-2">
                    {group.itens.map((item) => {
                      const active = selectedSet.includes(item);
                      const disabled = !active && selectedSet.length >= 4;
                      return (
                        <button
                          key={item}
                          type="button"
                          disabled={disabled}
                          onClick={() => handleToggleSelect(item, 4)}
                          className={`flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-lg border text-sm font-medium text-left transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                            active
                              ? 'bg-[#231712] text-[#FAF8F5] border-[#231712]'
                              : 'bg-[#FFFFFF] text-[#231712] border-[#231712]/12 hover:border-[#231712]/30'
                          }`}
                        >
                          <span className="truncate">{item}</span>
                          {active && <Check className="w-4 h-4 text-[#E3A857] shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Per-flavor Quantity List (Bolo no Pote, Bolo Grande, Combo Família, Docinhos) */}
          {!isAcai && (isQtyPerFlavor || isCombo) && (
            <div className="space-y-2.5">
              {isCombo && product.comboQtd && (
                <p className="text-xs text-[#68554B]">
                  Selecionados:{' '}
                  <strong className="tabular-nums text-[#231712]">
                    {totalUnitsSelected} de {product.comboQtd}
                  </strong>{' '}
                  (se escolher menos de {product.comboQtd}, completamos com o
                  primeiro sabor).
                </p>
              )}

              {sabores.map((sabor) => {
                const count = flavorCounts[sabor] || 0;
                return (
                  <div
                    key={sabor}
                    className={`flex items-center justify-between gap-3 px-4 py-3 rounded-xl border transition-colors ${
                      count > 0
                        ? 'bg-[#FFFFFF] border-[#B4690E]'
                        : 'bg-[#FFFFFF] border-[#231712]/10'
                    }`}
                  >
                    <span className="text-sm font-medium text-[#231712]">
                      {sabor}
                    </span>
                    <div className="flex items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => handleDeltaFlavor(sabor, -1)}
                        disabled={count === 0}
                        aria-label={`Diminuir ${sabor}`}
                        className="w-8 h-8 rounded-lg border border-[#231712]/15 flex items-center justify-center text-[#231712] hover:bg-[#F3EDE6] disabled:opacity-35 cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="tabular-nums text-sm font-semibold text-[#231712] w-6 text-center">
                        {count}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          handleDeltaFlavor(
                            sabor,
                            1,
                            isCombo ? product.comboQtd : undefined
                          )
                        }
                        disabled={
                          Boolean(isCombo && product.comboQtd && totalUnitsSelected >= product.comboQtd)
                        }
                        aria-label={`Aumentar ${sabor}`}
                        className="w-8 h-8 rounded-lg bg-[#231712] text-[#FAF8F5] hover:bg-[#3A2720] flex items-center justify-center disabled:opacity-35 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Multi-select flavor mode (+R$ 3 per extra flavor) */}
          {!isAcai && !isQtyPerFlavor && !isCombo && (
            <div className="space-y-2.5">
              {sabores.length > 1 && (
                <p className="text-xs text-[#68554B]">
                  1 sabor incluído no preço base (+R$ 3,00 por sabor adicional).
                </p>
              )}
              {sabores.map((sabor) => {
                const active = selectedSet.includes(sabor);
                return (
                  <button
                    key={sabor}
                    type="button"
                    onClick={() => handleToggleSelect(sabor)}
                    className={`w-full flex items-center justify-between gap-3 px-4 py-3.5 rounded-xl border text-left transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#231712] text-[#FAF8F5] border-[#231712]'
                        : 'bg-[#FFFFFF] text-[#231712] border-[#231712]/12 hover:border-[#231712]/30'
                    }`}
                  >
                    <span className="text-sm font-medium">{sabor}</span>
                    <span
                      className={`w-5 h-5 rounded-full flex items-center justify-center border ${
                        active
                          ? 'bg-[#B4690E] border-[#B4690E] text-white'
                          : 'border-[#231712]/25'
                      }`}
                    >
                      {active && <Check className="w-3.5 h-3.5" />}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-[#FFFFFF] border-t border-[#231712]/10 flex items-center justify-between gap-4">
          <div className="tabular-nums">
            <span className="block text-xs text-[#68554B]">Subtotal desta escolha</span>
            <span className="text-lg font-bold text-[#231712]">
              {isAcai
                ? formatBRL(product.preco)
                : isCombo
                  ? formatBRL(totalUnitsSelected > 0 ? product.preco : 0)
                  : isQtyPerFlavor
                    ? formatBRL(totalUnitsSelected * product.preco)
                    : selectedSet.length > 0
                      ? formatBRL(
                          product.preco +
                            (selectedSet.length > 1
                              ? (selectedSet.length - 1) * 3
                              : 0)
                        )
                      : formatBRL(0)}
            </span>
          </div>

          <button
            type="button"
            onClick={handleConfirm}
            disabled={!canConfirm}
            className="px-5 py-2.5 rounded-lg bg-[#B4690E] text-white hover:bg-[#8F5008] disabled:bg-[#231712]/20 disabled:text-[#231712]/40 disabled:cursor-not-allowed text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
          >
            Adicionar ao pedido
          </button>
        </div>
      </div>
    </div>
  );
}
