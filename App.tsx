import React, { useEffect, useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  FlatList,
  Alert,
  SafeAreaView,
  StatusBar,
} from 'react-native';
import * as SQLite from 'expo-sqlite';
import { Habito } from './types';

export default function App() {
  const [db, setDb] = useState<SQLite.SQLiteDatabase | null>(null);
  const [habitos, setHabitos] = useState<Habito[]>([]);
  const [nome, setNome] = useState<string>('');
  const [frequencia, setFrequencia] = useState<string>('');

  useEffect(() => {
    async function initDB() {
      try {
        const database = await SQLite.openDatabaseAsync('habitos.db');
        setDb(database);

        await database.execAsync(`
          CREATE TABLE IF NOT EXISTS habitos (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            nome TEXT NOT NULL,
            frequencia TEXT NOT NULL,
            concluido INTEGER DEFAULT 0
          );
        `);

        await carregarHabitos(database);
      } catch (error) {
        Alert.alert('Erro', 'Falha ao inicializar o banco de dados.');
        console.error(error);
      }
    }

    initDB();
  }, []);

  const carregarHabitos = async (database: SQLite.SQLiteDatabase) => {
    try {
      const result = await database.getAllAsync<Habito>(
        'SELECT * FROM habitos ORDER BY id DESC;'
      );
      setHabitos(result);
    } catch (error) {
      Alert.alert('Erro', 'Erro ao carregar a lista de hábitos.');
      console.error(error);
    }
  };

  const adicionarHabito = async () => {
    if (!nome.trim() || !frequencia.trim()) {
      Alert.alert('Atenção', 'Preencha o nome e a frequência do hábito.');
      return;
    }

    if (!db) return;

    try {
      await db.runAsync(
        'INSERT INTO habitos (nome, frequencia, concluido) VALUES (?, ?, 0);',
        [nome.trim(), frequencia.trim()]
      );

      setNome('');
      setFrequencia('');
      await carregarHabitos(db);
    } catch (error) {
      Alert.alert('Erro', 'Não foi possível salvar o hábito.');
      console.error(error);
    }
  };

  const alternarConcluido = async (id: number, statusAtual: number) => {
    if (!db) return;

    const novoStatus = statusAtual === 1 ? 0 : 1;

    try {
      await db.runAsync('UPDATE habitos SET concluido = ? WHERE id = ?;', [
        novoStatus,
        id,
      ]);
      await carregarHabitos(db);
    } catch (error) {
      Alert.alert('Erro', 'Erro ao atualizar hábito.');
      console.error(error);
    }
  };

  const removerHabito = async (id: number) => {
    if (!db) return;

    try {
      await db.runAsync('DELETE FROM habitos WHERE id = ?;', [id]);
      await carregarHabitos(db);
    } catch (error) {
      Alert.alert('Erro', 'Erro ao remover hábito.');
      console.error(error);
    }
  };

  const concluidosCount = habitos.filter((h) => h.concluido === 1).length;
  const totalCount = habitos.length;

  const renderItem = ({ item }: { item: Habito }) => (
    <View style={styles.card}>
      <TouchableOpacity
        style={styles.infoContainer}
        onPress={() => alternarConcluido(item.id, item.concluido)}
      >
        <Text
          style={[
            styles.habitoNome,
            item.concluido === 1 && styles.textoConcluido,
          ]}
        >
          {item.nome}
        </Text>
        <Text style={styles.habitoFrequencia}>{item.frequencia}</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.btnCheck}
        onPress={() => alternarConcluido(item.id, item.concluido)}
      >
        <Text style={styles.btnCheckText}>
          {item.concluido === 1 ? '✓ Concluído' : 'Concluir'}
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.btnRemover}
        onPress={() => removerHabito(item.id)}
      >
        <Text style={styles.btnRemoverText}>🗑️</Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" />
      <Text style={styles.titulo}>CONTROLE DE HÁBITOS</Text>

      <View style={styles.cardProgresso}>
        <Text style={styles.textoProgresso}>
          {totalCount > 0
            ? `${concluidosCount} de ${totalCount} hábitos concluídos`
            : 'Nenhum hábito registrado'}
        </Text>
      </View>

      <View style={styles.form}>
        <Text style={styles.subtitulo}>ADICIONAR NOVO</Text>

        <TextInput
          style={styles.input}
          placeholder="Nome do Hábito"
          value={nome}
          onChangeText={setNome}
        />

        <TextInput
          style={styles.input}
          placeholder="Frequência (ex.: Diário, Semanal)"
          value={frequencia}
          onChangeText={setFrequencia}
        />

        <TouchableOpacity style={styles.btnSalvar} onPress={adicionarHabito}>
          <Text style={styles.btnSalvarTexto}>SALVAR HÁBITO</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.subtituloLista}>MEUS HÁBITOS</Text>

      <FlatList
        data={habitos}
        keyExtractor={(item) => item.id.toString()}
        renderItem={renderItem}
        contentContainerStyle={styles.listaContainer}
        ListEmptyComponent={
          <Text style={styles.textoVazio}>
            Nenhum hábito cadastrado ainda.
          </Text>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
    paddingHorizontal: 16,
    paddingTop: 10,
  },
  titulo: {
    fontSize: 22,
    fontWeight: 'bold',
    textAlign: 'center',
    marginVertical: 12,
    color: '#333',
  },
  cardProgresso: {
    backgroundColor: '#E2E8F0',
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
    alignItems: 'center',
  },
  textoProgresso: {
    fontSize: 14,
    fontWeight: '600',
    color: '#475569',
  },
  form: {
    backgroundColor: '#FFF',
    padding: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E0E0E0',
    marginBottom: 16,
  },
  subtitulo: {
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 12,
    color: '#555',
  },
  input: {
    borderWidth: 1,
    borderColor: '#CCC',
    borderRadius: 6,
    padding: 10,
    marginBottom: 10,
    fontSize: 14,
  },
  btnSalvar: {
    backgroundColor: '#2563EB',
    padding: 12,
    borderRadius: 6,
    alignItems: 'center',
    marginTop: 4,
  },
  btnSalvarTexto: {
    color: '#FFF',
    fontWeight: 'bold',
    fontSize: 14,
  },
  subtituloLista: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 8,
    color: '#333',
  },
  listaContainer: {
    paddingBottom: 20,
  },
  card: {
    backgroundColor: '#FFF',
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  infoContainer: {
    flex: 1,
  },
  habitoNome: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1E293B',
  },
  textoConcluido: {
    textDecorationLine: 'line-through',
    color: '#94A3B8',
  },
  habitoFrequencia: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  btnCheck: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
    marginRight: 8,
  },
  btnCheckText: {
    fontSize: 12,
    color: '#0F172A',
    fontWeight: '500',
  },
  btnRemover: {
    padding: 6,
  },
  btnRemoverText: {
    fontSize: 16,
  },
  textoVazio: {
    textAlign: 'center',
    color: '#64748B',
    marginTop: 20,
    fontSize: 14,
  },
});