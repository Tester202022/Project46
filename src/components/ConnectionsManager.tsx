import React, { useState, useEffect } from 'react';
import { 
  Phone, 
  Search, 
  Building2, 
  UserCheck, 
  Copy, 
  Trash2, 
  Plus, 
  Loader2, 
  CheckCircle, 
  Users, 
  ExternalLink,
  Smartphone,
  Mail,
  MapPin,
  ClipboardCheck,
  Building,
  Settings,
  Key,
  Lock
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface Connection {
  id?: string;
  cnpj: string;
  companyName: string;
  fantasyName: string;
  ownerName: string;
  ownerCpf: string;
  phones: string[];
  emails?: string[];
  address?: string;
  createdAt: string;
}

interface ConnectionsManagerProps {
  connections: Connection[];
  onAddConnection: (collectionName: string, data: any) => Promise<any>;
  onDeleteConnection: (collectionName: string, id: string) => Promise<any>;
  notify: (msg: string, type?: 'success' | 'error' | 'info') => void;
  currentProfile: any;
}

export const ConnectionsManager: React.FC<ConnectionsManagerProps> = ({
  connections,
  onAddConnection,
  onDeleteConnection,
  notify,
  currentProfile
}) => {
  const [cnpjInput, setCnpjInput] = useState('');
  const [isCnpjLoading, setIsCnpjLoading] = useState(false);
  const [cnpjResult, setCnpjResult] = useState<any | null>(null);

  const [isCpfLoading, setIsCpfLoading] = useState(false);
  const [cpfResult, setCpfResult] = useState<any | null>(null);
  const [selectedSocio, setSelectedSocio] = useState<any | null>(null);
  const [phonesFound, setPhonesFound] = useState<string[]>([]);
  const [emailsFound, setEmailsFound] = useState<string[]>([]);

  const [savedSearch, setSavedSearch] = useState('');
  const [savingConnection, setSavingConnection] = useState(false);

  // FDX Token configuration states
  const [fdxToken, setFdxToken] = useState('afd5fa3e13ac917abeef377f2acb5f6c');
  const [isTokenEditing, setIsTokenEditing] = useState(false);
  const [isSavingToken, setIsSavingToken] = useState(false);

  useEffect(() => {
    fetchFdxConfig();
  }, []);

  const fetchFdxConfig = async () => {
    try {
      const res = await fetch('/api/fdx/config');
      if (res.ok) {
        const data = await res.json();
        if (data.token) {
          setFdxToken(data.token);
        }
      }
    } catch (err) {
      console.error('Error fetching FDX config:', err);
    }
  };

  const handleSaveFdxToken = async () => {
    setIsSavingToken(true);
    try {
      const res = await fetch('/api/fdx/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: fdxToken })
      });
      if (res.ok) {
        notify('Token da API FDX atualizado com sucesso!', 'success');
        setIsTokenEditing(false);
      } else {
        throw new Error('Falha ao salvar');
      }
    } catch (err) {
      console.error(err);
      notify('Erro ao salvar token da API FDX.', 'error');
    } finally {
      setIsSavingToken(false);
    }
  };

  // Formata o CNPJ digitado
  const formatCNPJ = (value: string) => {
    const raw = value.replace(/\D/g, '');
    if (raw.length <= 14) {
      setCnpjInput(
        raw
          .replace(/^(\d{2})(\d)/, '$1.$2')
          .replace(/^(\d{2})\.(\d{3})(\d)/, '$1.$2.$3')
          .replace(/\.(\d{3})(\d)/, '.$1/$2')
          .replace(/(\d{4})(\d)/, '$1-$2')
      );
    }
  };

  // Faz a chamada na API de CNPJ
  const handleCnpjSearch = async () => {
    const cleanCnpj = cnpjInput.replace(/\D/g, '');
    if (cleanCnpj.length !== 14) {
      notify('Por favor, digite um CNPJ válido com 14 dígitos.', 'error');
      return;
    }

    setIsCnpjLoading(true);
    setCnpjResult(null);
    setCpfResult(null);
    setSelectedSocio(null);
    setPhonesFound([]);
    setEmailsFound([]);

    try {
      const res = await fetch(`/api/fdx/cnpj/${cleanCnpj}`);
      
      if (!res.ok) {
        throw new Error('Falha ao buscar dados do CNPJ');
      }

      const data = await res.json();
      console.log('CNPJ API Result:', data);

      if (data.status === false || data.response === 'Not exist' || !data) {
        notify('CNPJ não encontrado ou indisponível.', 'error');
        setIsCnpjLoading(false);
        return;
      }

      // Atribui o resultado para renderização
      // A estrutura da resposta pode variar dependendo do retorno da fdxapis, vamos normalizar
      // Geralmente retorna { razao_social, nome_fantasia, qsa: [...] ou socios: [...] }
      const normalizedData = {
        razao_social: data.razao_social || data.nome || data.razao_social_empresa || 'Empresa não identificada',
        nome_fantasia: data.nome_fantasia || data.fantasia || 'Sem nome fantasia',
        cnpj: data.cnpj || cleanCnpj,
        situacao: data.situacao || data.status_cadastral || 'Ativa',
        socios: data.socios || data.qsa || data.quadro_socios_administradores || [],
        logradouro: data.logradouro || data.endereco_logradouro || '',
        numero: data.numero || data.endereco_numero || '',
        bairro: data.bairro || data.endereco_bairro || '',
        municipio: data.municipio || data.cidade || '',
        uf: data.uf || data.estado || ''
      };

      setCnpjResult(normalizedData);
      notify('CNPJ carregado com sucesso!', 'success');
    } catch (err: any) {
      console.error(err);
      notify('Erro de conexão ao buscar o CNPJ na API FDX.', 'error');
    } finally {
      setIsCnpjLoading(false);
    }
  };

  // Faz a chamada na API de CPF (Investigação do Sócio)
  const handleCpfSearch = async (socio: any) => {
    // Normaliza CPF do sócio se houver
    const cpfRaw = String(socio.cpf || socio.cnpj || '').replace(/\D/g, '');
    
    let cpfQuery = cpfRaw;
    if (!cpfQuery) {
      // Se não vier CPF, vamos pedir para o usuário preencher
      const userCpf = window.prompt(`Informe o CPF completo do sócio ${socio.nome || socio.nome_socio}:`);
      if (!userCpf) return;
      cpfQuery = userCpf.replace(/\D/g, '');
    }

    if (cpfQuery.length !== 11) {
      notify('CPF deve conter exatamente 11 dígitos.', 'error');
      return;
    }

    setIsCpfLoading(true);
    setSelectedSocio(socio);
    setPhonesFound([]);
    setEmailsFound([]);

    try {
      const res = await fetch(`/api/fdx/cpf/${cpfQuery}`);
      if (!res.ok) {
        throw new Error('Falha ao buscar dados do CPF');
      }

      const data = await res.json();
      console.log('CPF API Result:', data);

      if (data.status === false || !data) {
        notify('CPF não localizado ou consulta sem retorno.', 'info');
        setIsCpfLoading(false);
        return;
      }

      // Normaliza os telefones e emails encontrados
      // Geralmente as APIs de enriquecimento trazem listas de telefones em arrays ou objetos estruturados
      let foundPhones: string[] = [];
      let foundEmails: string[] = [];

      // Tratamento genérico para achar arrays de telefones no objeto retornado
      if (data.telefones && Array.isArray(data.telefones)) {
        foundPhones = data.telefones.map((t: any) => {
          if (typeof t === 'string') return t;
          return t.numero || t.telefone || `${t.ddd}${t.numero || t.fone}`;
        });
      } else if (data.contatos && Array.isArray(data.contatos)) {
        foundPhones = data.contatos
          .filter((c: any) => c.tipo === 'TELEFONE' || c.tipo === 'CELULAR')
          .map((c: any) => c.contato || c.valor);
      } else if (data.response && typeof data.response === 'object') {
        const resp = data.response;
        if (resp.telefones && Array.isArray(resp.telefones)) {
          foundPhones = resp.telefones.map((t: any) => t.numero || t.telefone);
        }
      }

      // Se não encontrou telefones, tenta mapear chaves extras comuns
      if (foundPhones.length === 0) {
        const possiblePhoneKeys = ['telefone', 'celular', 'fone', 'telefone1', 'telefone2', 'whatsapp'];
        possiblePhoneKeys.forEach(key => {
          if (data[key]) foundPhones.push(String(data[key]));
        });
      }

      // Tratamento genérico para achar emails
      if (data.emails && Array.isArray(data.emails)) {
        foundEmails = data.emails.map((e: any) => (typeof e === 'string' ? e : e.email || e.endereco));
      } else {
        const possibleEmailKeys = ['email', 'email1', 'email2'];
        possibleEmailKeys.forEach(key => {
          if (data[key]) foundEmails.push(String(data[key]));
        });
      }

      // Filtra números em branco ou vazios e limpa pontuações repetidas
      setPhonesFound([...new Set(foundPhones.filter(p => !!p))]);
      setEmailsFound([...new Set(foundEmails.filter(e => !!e))]);
      setCpfResult({ ...data, matchedCpf: cpfQuery });
      
      notify('Telefones e vínculos localizados com sucesso!', 'success');
    } catch (err: any) {
      console.error(err);
      notify('Erro de conexão ao buscar telefones do sócio.', 'error');
    } finally {
      setIsCpfLoading(false);
    }
  };

  // Salva o vínculo no Firestore
  const handleSaveConnection = async () => {
    if (!cnpjResult || !selectedSocio) {
      notify('Realize as consultas para obter os dados do sócio antes de salvar.', 'error');
      return;
    }

    setSavingConnection(true);

    const fullAddress = `${cnpjResult.logradouro}, ${cnpjResult.numero}${cnpjResult.bairro ? ` - ${cnpjResult.bairro}` : ''} • ${cnpjResult.municipio}/${cnpjResult.uf}`;

    const newConn: Connection = {
      cnpj: cnpjResult.cnpj,
      companyName: cnpjResult.razao_social,
      fantasyName: cnpjResult.nome_fantasia,
      ownerName: selectedSocio.nome || selectedSocio.nome_socio || 'Administrador',
      ownerCpf: cpfResult?.matchedCpf || selectedSocio.cpf || 'Não informado',
      phones: phonesFound.length > 0 ? phonesFound : [],
      emails: emailsFound.length > 0 ? emailsFound : [],
      address: fullAddress,
      createdAt: new Date().toISOString()
    };

    try {
      await onAddConnection('connections', newConn);
      notify('Vínculo e telefones do sócio salvos com sucesso nas Ligações!', 'success');
      
      // Limpa dados de busca após sucesso
      setCnpjInput('');
      setCnpjResult(null);
      setCpfResult(null);
      setSelectedSocio(null);
      setPhonesFound([]);
      setEmailsFound([]);
    } catch (err: any) {
      console.error(err);
      notify('Erro ao salvar conexão na base de dados.', 'error');
    } finally {
      setSavingConnection(false);
    }
  };

  // Copia o telefone para a área de transferência
  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    notify('Copiado para a área de transferência!', 'success');
  };

  const filteredConnections = connections.filter(conn => {
    const s = savedSearch.toLowerCase();
    return (
      conn.cnpj.includes(s) ||
      conn.companyName.toLowerCase().includes(s) ||
      conn.fantasyName.toLowerCase().includes(s) ||
      conn.ownerName.toLowerCase().includes(s) ||
      conn.ownerCpf.includes(s)
    );
  });

  return (
    <div className="space-y-8 pb-10">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-3">
            <Phone className="text-blue-600" size={28} /> Ligações & Cruzamento de Sócios (FDX)
          </h2>
          <p className="text-slate-500 text-sm mt-1">
            Informe o CNPJ de uma empresa, descubra os sócios administradores por CPF e puxe a lista qualificada de telefones.
          </p>
        </div>
        <button
          onClick={() => setIsTokenEditing(!isTokenEditing)}
          className="flex items-center gap-1.5 self-start md:self-auto px-4 py-2 border border-slate-200 hover:border-blue-300 hover:bg-blue-50/20 rounded-xl text-xs font-black text-slate-600 hover:text-blue-600 transition-all active:scale-95 shrink-0"
        >
          <Settings size={14} className={isTokenEditing ? "rotate-45 transition-transform" : ""} />
          {isTokenEditing ? 'Ocultar Token API' : 'Configurar Token API'}
        </button>
      </div>

      <AnimatePresence>
        {isTokenEditing && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="bg-slate-50 border border-slate-200 rounded-3xl p-5 md:p-6 space-y-4">
              <div className="flex items-center gap-2 text-slate-700">
                <Key size={16} className="text-blue-600" />
                <span className="font-extrabold text-xs uppercase tracking-wider">Chave de Acesso / Token FDX API</span>
              </div>
              <p className="text-xs text-slate-500 leading-relaxed max-w-2xl">
                O cruzamento de CPFs das sociedades e busca de telefones utiliza a API profissional da FDX. Se o token atual estiver sem saldo ou indisponível na Receita Federal, você pode inserir sua chave de acesso personalizada abaixo para restabelecer a consulta imediata:
              </p>
              <div className="flex flex-col sm:flex-row gap-3 max-w-3xl">
                <div className="relative flex-1">
                  <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                  <input
                    type="text"
                    placeholder="Cole seu token FDX aqui..."
                    className="w-full pl-11 pr-4 h-12 bg-white border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-100 transition-all font-mono text-xs font-bold text-slate-800"
                    value={fdxToken}
                    onChange={(e) => setFdxToken(e.target.value)}
                  />
                </div>
                <button
                  onClick={handleSaveFdxToken}
                  disabled={isSavingToken}
                  className="h-12 px-6 bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-xs uppercase tracking-wider rounded-xl flex items-center justify-center gap-2 transition-all active:scale-95 disabled:opacity-50"
                >
                  {isSavingToken ? <Loader2 className="animate-spin" size={14} /> : 'Salvar Token'}
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Painel Esquerdo: Busca e Descoberta */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white p-6 rounded-[32px] border border-slate-100 shadow-sm space-y-6">
            <h3 className="text-base font-black text-slate-800 uppercase tracking-wider flex items-center gap-2">
              <Building size={18} className="text-blue-600" /> Consultar CNPJ Externo
            </h3>

            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="absolute left-4 top-1/2 -transparent -translate-y-1/2 text-slate-400" size={20} />
                <input 
                  type="text"
                  placeholder="00.000.000/0000-00"
                  className="w-full pl-12 pr-4 h-14 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:ring-4 focus:ring-blue-100 transition-all font-bold text-sm tracking-wide"
                  value={cnpjInput}
                  onChange={(e) => formatCNPJ(e.target.value)}
                />
              </div>
              <button 
                onClick={handleCnpjSearch}
                disabled={isCnpjLoading}
                className="h-14 px-8 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-2xl flex items-center justify-center gap-2 transition-all hover:scale-[1.02] active:scale-95 shadow-md shadow-blue-100 disabled:opacity-50"
              >
                {isCnpjLoading ? (
                  <Loader2 className="animate-spin" size={20} />
                ) : (
                  <>Descobrir Sócios</>
                )}
              </button>
            </div>

            {/* Resultado do CNPJ */}
            <AnimatePresence mode="wait">
              {cnpjResult && (
                <motion.div 
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -15 }}
                  className="space-y-6 pt-4 border-t border-slate-100"
                >
                  <div className="bg-slate-50 p-6 rounded-2xl border border-slate-100 grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <span className="text-[9px] font-black uppercase text-slate-400 tracking-widest leading-none">Razão Social / Fantasia</span>
                      <p className="font-extrabold text-slate-800 leading-tight truncate">{cnpjResult.razao_social}</p>
                      <p className="text-slate-500 font-medium text-xs truncate">{cnpjResult.nome_fantasia}</p>
                    </div>
                    <div className="space-y-1">
                      <span className="text-[9px] font-black uppercase text-slate-400 tracking-widest leading-none">CNPJ / Situação</span>
                      <p className="font-mono text-xs font-bold text-slate-700">{cnpjResult.cnpj}</p>
                      <span className={`inline-flex items-center text-[9px] font-black px-2 py-0.5 rounded uppercase ${cnpjResult.situacao.toLowerCase().includes('ativa') ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600'}`}>
                        {cnpjResult.situacao}
                      </span>
                    </div>

                    {(cnpjResult.logradouro || cnpjResult.municipio) && (
                      <div className="col-span-1 md:col-span-2 space-y-1 flex items-start gap-2 text-slate-600">
                        <MapPin size={14} className="shrink-0 mt-0.5" />
                        <p className="text-xs font-medium leading-tight">
                          {cnpjResult.logradouro}, {cnpjResult.numero} • {cnpjResult.bairro} • {cnpjResult.municipio}/{cnpjResult.uf}
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Quadro Societário (QSA) */}
                  <div className="space-y-3">
                    <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Sócios e Administradores (QSA)</h4>
                    
                    {(!cnpjResult.socios || cnpjResult.socios.length === 0) ? (
                      <div className="p-4 bg-amber-50 rounded-xl text-amber-800 text-xs text-center font-medium italic">
                        Nenhum sócio ou administrador listado publicamente para este CNPJ.
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {cnpjResult.socios.map((socio: any, idx: number) => {
                          const hasExactCpf = socio.cpf && socio.cpf.length >= 11 && !socio.cpf.includes('*');
                          return (
                            <div 
                              key={`socio-${idx}`}
                              className="p-4 bg-white border border-slate-100 rounded-2xl shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4 hover:border-blue-200 transition-all"
                            >
                              <div className="flex items-center gap-3">
                                <div className="w-10 h-10 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center font-bold text-sm shrink-0">
                                  {socio.nome?.charAt(0) || socio.nome_socio?.charAt(0) || 'S'}
                                </div>
                                <div className="min-w-0">
                                  <p className="font-extrabold text-slate-800 text-[13px] uppercase line-clamp-1">{socio.nome || socio.nome_socio}</p>
                                  <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-0.5">
                                    {socio.qualificacao || socio.funcao || 'Sócio Administrador'} • CPF: {socio.cpf || socio.cnpj || 'Incompleto na Receita'}
                                  </p>
                                </div>
                              </div>

                              <button 
                                onClick={() => handleCpfSearch(socio)}
                                disabled={isCpfLoading}
                                className="px-4 py-2 bg-blue-50 text-blue-600 font-extrabold text-[10px] uppercase tracking-wider rounded-xl hover:bg-blue-100 transition-all flex items-center gap-1.5 self-end md:self-auto disabled:opacity-50"
                              >
                                {isCpfLoading && selectedSocio?.nome === socio.nome ? (
                                  <Loader2 className="animate-spin" size={12} />
                                ) : (
                                  <><Search size={12} /> Desvincular Telefones</>
                                )}
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Dossiê de Telefones / Contatos do Sócio */}
          <AnimatePresence>
            {selectedSocio && (cpfResult || phonesFound.length > 0) && (
              <motion.div 
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                className="bg-white p-6 rounded-[32px] border border-slate-100 shadow-sm space-y-6"
              >
                <div className="flex justify-between items-start gap-4">
                  <div>
                    <span className="text-[9px] font-black text-blue-600 uppercase tracking-widest block mb-1">Enriquecimento e Telefones</span>
                    <h3 className="text-lg font-black text-slate-800 uppercase tracking-tighter">{selectedSocio.nome || selectedSocio.nome_socio}</h3>
                    <p className="text-xs font-semibold text-slate-400 mt-0.5">Dossiê e canais de contato localizados</p>
                  </div>

                  <button 
                    onClick={handleSaveConnection}
                    disabled={savingConnection}
                    className="px-5 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs uppercase tracking-widest rounded-xl flex items-center gap-1.5 transition-all shadow-md shadow-emerald-50"
                  >
                    {savingConnection ? (
                      <Loader2 className="animate-spin" size={14} />
                    ) : (
                      <><Plus size={14} /> Salvar nos Contatos</>
                    )}
                  </button>
                </div>

                {/* Telefones localizados */}
                <div className="space-y-4">
                  <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                    <Smartphone size={14} className="text-blue-500" /> Números de Telefone Vinculados
                  </h4>

                  {phonesFound.length === 0 ? (
                    <div className="p-4 bg-slate-50 border border-slate-100 rounded-xl text-slate-400 text-center italic text-xs font-semibold">
                      Nenhum telefone encontrado na consulta inteligente deste CPF.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {phonesFound.map((phone, idx) => (
                        <div 
                          key={`phone-${idx}`} 
                          className="flex items-center justify-between p-3.5 bg-slate-50 border border-slate-100 rounded-xl hover:bg-blue-50/20 transition-all"
                        >
                          <span className="font-mono text-sm font-extrabold text-slate-700 select-all">{phone}</span>
                          <div className="flex gap-1 shrink-0">
                            <button 
                              onClick={() => copyToClipboard(phone)}
                              className="p-1.5 bg-white border border-slate-200 text-slate-500 hover:text-blue-600 hover:border-blue-200 rounded-lg transition-all"
                              title="Copiar número"
                            >
                              <Copy size={12} />
                            </button>
                            <a 
                              href={`https://wa.me/55${phone.replace(/\D/g, '')}`} 
                              target="_blank" 
                              referrerPolicy="no-referrer"
                              className="p-1.5 bg-emerald-50 text-emerald-600 hover:bg-emerald-100 rounded-lg transition-all"
                              title="Chamar no WhatsApp"
                            >
                              <ExternalLink size={12} />
                            </a>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Emails localizados */}
                {emailsFound.length > 0 && (
                  <div className="space-y-3">
                    <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                      <Mail size={14} className="text-purple-500" /> Endereços de Email Registrados
                    </h4>
                    <div className="space-y-1">
                      {emailsFound.map((email, idx) => (
                        <div 
                          key={`email-${idx}`} 
                          className="flex items-center justify-between p-3 bg-slate-50 border border-slate-100 rounded-2xl"
                        >
                          <span className="text-xs font-bold text-slate-600 truncate">{email}</span>
                          <button 
                            onClick={() => copyToClipboard(email)}
                            className="p-1 text-slate-400 hover:text-blue-600 rounded-lg"
                            title="Copiar email"
                          >
                            <Copy size={12} />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Painel Direito: Lista de Conexões Salvas */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white p-6 rounded-[32px] border border-slate-100 shadow-sm space-y-6">
            <div className="flex justify-between items-center">
              <div>
                <h3 className="text-base font-black text-slate-800 uppercase tracking-wider flex items-center gap-2">
                  <UserCheck size={18} className="text-blue-600" /> Cadastro de Ligações
                </h3>
                <p className="text-slate-400 text-[10px] font-bold uppercase tracking-wider mt-0.5">{connections.length} contatos qualificados</p>
              </div>
            </div>

            {/* Busca de conexões */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -transparent -translate-y-1/2 text-slate-400" size={16} />
              <input 
                type="text"
                placeholder="Filtrar por nome, cnpj, sócio..."
                className="w-full pl-10 pr-4 h-10 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-100 transition-all text-xs font-semibold"
                value={savedSearch}
                onChange={(e) => setSavedSearch(e.target.value)}
              />
            </div>

            {/* Listagem */}
            <div className="space-y-3 max-h-[70vh] overflow-y-auto pr-1">
              {filteredConnections.length === 0 ? (
                <div className="text-center py-10 border border-dashed border-slate-200 rounded-2xl">
                  <Users className="mx-auto text-slate-300 mb-2" size={32} />
                  <p className="text-slate-400 text-xs font-bold uppercase tracking-wider italic">Nenhum registro armazenado</p>
                  <p className="text-slate-400 text-[10px] mt-1 max-w-xs mx-auto">Consulte um CNPJ ao lado para descobrir os administradores e salvar os seus vínculos.</p>
                </div>
              ) : (
                filteredConnections.map((conn) => (
                  <div 
                    key={conn.id} 
                    className="p-4 bg-slate-50 hover:bg-slate-100/60 border border-slate-100 hover:border-slate-200 rounded-2xl transition-all shadow-sm space-y-3 relative group"
                  >
                    <button 
                      onClick={async () => {
                        if (window.confirm(`Tem certeza que deseja remover as Ligações da empresa ${conn.companyName}?`)) {
                          if (conn.id) {
                            try {
                              await onDeleteConnection('connections', conn.id);
                              notify('Ligação removida com sucesso.', 'info');
                            } catch (err) {
                              notify('Erro ao excluir registro das Ligações.', 'error');
                            }
                          }
                        }
                      }}
                      className="absolute right-3 top-3 p-1.5 bg-white border border-slate-100 hover:bg-red-50 hover:text-red-500 rounded-lg text-slate-400 opacity-0 group-hover:opacity-100 transition-all"
                      title="Excluir vínculo"
                    >
                      <Trash2 size={12} />
                    </button>

                    <div>
                      <h4 className="font-black text-slate-800 text-xs uppercase leading-tight line-clamp-1 pr-5">{conn.companyName}</h4>
                      {conn.fantasyName && <p className="text-[10px] text-slate-500 font-semibold truncate leading-tight mt-0.5">{conn.fantasyName}</p>}
                      <p className="text-[9px] font-mono text-slate-400 mt-1">CNPJ: {conn.cnpj}</p>
                    </div>

                    <div className="h-px bg-slate-200/50" />

                    <div className="space-y-1">
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Sócio Administrador</p>
                      <p className="font-extrabold text-slate-800 text-xs uppercase">{conn.ownerName}</p>
                      <p className="text-[9px] text-slate-500 font-bold">CPF: {conn.ownerCpf}</p>
                    </div>

                    {conn.phones && conn.phones.length > 0 && (
                      <div className="space-y-1.5 pt-1">
                        <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Canais de Contato</p>
                        <div className="flex flex-wrap gap-1">
                          {conn.phones.slice(0, 3).map((ph, idx) => (
                            <div 
                              key={`ph-${idx}`}
                              className="px-2.5 py-1 bg-white border border-slate-200 rounded-lg flex items-center gap-1.5 text-[10px] font-semibold text-slate-700"
                            >
                              <Phone size={10} className="text-blue-500" />
                              <span className="font-mono">{ph}</span>
                              <button 
                                onClick={() => copyToClipboard(ph)}
                                className="text-slate-400 hover:text-blue-500 shrink-0 ml-0.5"
                              >
                                <Copy size={8} />
                              </button>
                            </div>
                          ))}
                          {conn.phones.length > 3 && (
                            <span className="px-2 py-0.5 bg-slate-200 rounded text-[9px] text-slate-600 font-bold">
                              +{conn.phones.length - 3} mais
                            </span>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
