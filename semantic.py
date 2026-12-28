"""Local multilingual E5 inference. No player data is sent to the model host."""
from hashlib import sha256
from pathlib import Path
from tempfile import NamedTemporaryFile
from threading import Lock

import numpy as np
import requests

BASE = "https://huggingface.co/Xenova/multilingual-e5-small/resolve/761b726dd34fb83930e26aab4e9ac3899aa1fa78/"
FILES = {
    "tokenizer.json": "0b44a9d7b51c3c62626640cda0e2c2f70fdacdc25bbbd68038369d14ebdf4c39",
    "onnx/model_quantized.onnx": "f80102d3f2a1229f387d3c81909990d8945513e347b0eab049f7de3c6f98c193",
}
CACHE = Path.home() / ".cache" / "tusgal"
LOCK = Lock()


def artifact(name):
    CACHE.mkdir(parents=True, exist_ok=True)
    final = CACHE / FILES[name]
    if final.is_file():
        return str(final)
    digest = sha256()
    with NamedTemporaryFile(dir=CACHE, delete=False) as f:
        partial = Path(f.name)
        try:
            with requests.get(BASE+name, stream=True, timeout=(10, 60)) as res:
                res.raise_for_status()
                for chunk in res.iter_content(1024*256):
                    digest.update(chunk)
                    f.write(chunk)
            if digest.hexdigest() != FILES[name]:
                raise ValueError("Unexpected model file")
            f.close()
            partial.replace(final)
        finally:
            f.close()
            partial.unlink(missing_ok=True)
    return str(final)


class Encoder:
    def __init__(self):
        from tokenizers import Tokenizer
        import onnxruntime as ort
        self.tokenizer = Tokenizer.from_file(artifact("tokenizer.json"))
        self.tokenizer.enable_truncation(max_length=128)
        self.tokenizer.enable_padding(pad_id=1, pad_token="<pad>")
        opt = ort.SessionOptions()
        opt.intra_op_num_threads = 2
        opt.inter_op_num_threads = 1
        opt.enable_cpu_mem_arena = False
        self.session = ort.InferenceSession(artifact("onnx/model_quantized.onnx"),
                                            opt, providers=["CPUExecutionProvider"])

    def encode(self, texts):
        vectors = []
        with LOCK:
            for i in range(0, len(texts), 6):
                tokens = self.tokenizer.encode_batch(["query: " + t for t in texts[i:i+6]])
                ids = np.array([t.ids for t in tokens], dtype=np.int64)
                mask = np.array([t.attention_mask for t in tokens], dtype=np.int64)
                inputs = dict(input_ids=ids, attention_mask=mask, token_type_ids=np.zeros_like(ids))
                hidden = self.session.run(None, {v.name:inputs[v.name] for v in self.session.get_inputs()})[0]
                mean = (hidden * mask[...,None].astype(np.float32)).sum(1)/mask.sum(1,keepdims=True)
                vectors.append(mean / np.maximum(np.linalg.norm(mean,axis=1,keepdims=True),1e-9))
        return np.concatenate(vectors)


# The neural model selects evidence, the text below keeps interpretations bounded.
REFLECTIONS = {
 "Тэнцвэр":("Эсрэг байр сууринаас эвлэрэх цэг хайх нь чамд ойр байж мэднэ.", "Ямар үед дундыг баримтлалгүй нэг талыг сонгох хэрэгтэй болдог вэ?"),
 "Эрх чөлөө":("Чамд сонголтоо өөрөө хийх боломж үнэ цэнтэй бололтой.", "Чиний шийдвэрийг хүндэлж байгаагаа хүн яаж харуулбал сайхан санагддаг вэ?"),
 "Үнэнч, найдвартай байдал":("Сэтгэл хөдөлгөсөн үгнээс гадна дараа нь найдаж болох эсэхийг чи анзаардаг байж мэднэ.", "Чиний хувьд хүнд итгэж болохыг юу харуулдаг вэ?"),
 "Амар тайван байдал":("Өөрийн хэмнэлээр амьсгаа авах боломж чамд чухал бололтой.", "Ямар орчинд, хэний дэргэд чи хамгийн их тайвширдаг вэ?"),
 "Дотно холбоо":("Сэтгэлээ чөлөөтэй хуваалцах, хэн нэгний хувьд онцгой гэдгээ мэдрэх нь чамд үнэ цэнтэй байж мэднэ.", "Хүнтэй дотносож байгаагаа чи ямар мөчид хамгийн тод мэдэрдэг вэ?"),
 "Шинэ зүйл нээх":("Танил бус зүйлийг өөрөө туршиж мэдэх боломж чамайг татдаг бололтой.", "Хамгийн сүүлд өөрийгөө юугаар гайхшруулсан бэ?"),
 "Өсөж хөгжих":("Шинэ зүйл сурч, урагшилж байгаагаа мэдрэх нь чамд урам өгдөг байж мэднэ.", "Хэн ч анзаараагүй ч өөрөө бахархдаг ямар ахиц гаргав?"),
 "Халамж":("Хэн нэгэн жижигхэн зүйлийг ч анзаарч, сэтгэл гаргах нь чамд хайрын илэрхийлэл байж болох юм.", "Чи өөрөө бусдад өгдөг халамжаасаа алийг нь авахыг хүсдэг вэ?"),
 "Зориг, өөртөө итгэх итгэл":("Эргэлзэж байсан ч алхам хийх чадварыг чи үнэлдэг юм шиг байна.", "Чамд ямар үед өөрийнхөөрөө байх зориг төрдөг вэ?"),
 "Учрыг нь ойлгох":("Тодорхойгүй байдлын цаана юу байгааг мэдэж байж чи санаа амардаг байж мэднэ.", "Ямар үед тайлбар хэрэгтэй, ямар үед зүгээр л сонсох хүн хэрэгтэй болдог вэ?"),
 "Хувийн орон зай":("Хэзээ сэтгэлээ нээхээ өөрөө шийдэх нь чамд чухал байж мэднэ.", "Чамд зай хэрэгтэй үед бусад хүн яавал хамгийн их дэм болдог вэ?"),
 "Догдлол, эрч хүч":("Өдөр тутмын хэмнэлийг өөрчлөх гэнэтийн сайхан мөчүүд чамд урам өгдөг бололтой.", "Ойрд юуг хамгийн их догдлон хүлээж байна вэ?"),
 "Өөрийн гэсэн онцлог":("Өөрийн өнгө төрхөө хадгалж, бусдын ялгааг ч анзаарах нь чамд чухал байж мэднэ.", "Өөрийгөө хамгийн чөлөөтэй илэрхийлсэн мөчөө санаж байна уу?"),
 "Анзаарагдаж, үнэлэгдэх":("Гаргасан хичээл зүтгэлийг чинь хүн анзаарч хэлэхэд чамд их урам өгдөг байж мэднэ.", "Ямар үгийг хэнээс сонсвол чамд хамгийн үнэ цэнтэй санагдах бол?")
}


def compare(rows, encoder):
    """Retrieve evidence across chapters, including answers written by hand."""
    from questions import SCENES

    titles = list(REFLECTIONS)
    codes = dict(zip("ABCDEFGHIJKLMN", titles))
    labels, texts = [], []
    for row, q in zip(rows, SCENES):
        choice = row["choice"]
        if q["branches"]:
            pool = q["branches"]["reasons"]
            options = {**pool["*"], **pool.get(choice, {})}
            labels.append(next((codes[k] for k, text in options.items() if row["why"] == text), None))
            texts.append(row["why"])
        else:
            options = dict(zip(q["choices"], q["keys"]))
            labels.append(codes.get(options.get(choice)))
            texts.append(choice)
    probes = [f"{title}. {REFLECTIONS[title][0]}" for title in titles]
    vectors = encoder.encode(texts + probes)
    vectors -= vectors.mean(0)
    vectors /= np.maximum(np.linalg.norm(vectors,axis=1,keepdims=True),1e-8)
    emb = vectors[:len(rows)]
    similarities = emb @ emb.T
    affinities = emb @ vectors[len(rows):].T

    pairs = []
    for i in range(len(rows)):
        for j in range(i+1,len(rows)):
            if i//5 == j//5 or texts[i]==texts[j]:
                continue
            same = labels[i] and labels[i] == labels[j]
            pos = titles.index(labels[i]) if same else int((affinities[i]+affinities[j]).argmax())
            consistent = all(pos in affinities[k].argsort()[-3:] for k in (i,j))
            similar = float(similarities[i,j])
            score = similar + 0.18*bool(same) + 0.1*consistent
            if not labels[j] or not labels[i]:
                score += .08
            pairs.append((score,i,j,pos, bool(same and consistent and similar>0)))
    parts, used, seen = [],set(),set()
    reflect = "Хариултуудынхаа аль нэгийг жилийн өмнө өөрөөр хэлэх байсан уу?"
    for score,i,j,pos,matched in sorted(pairs,reverse=True):
        if i in used or j in used or pos in seen:
            continue
        title = titles[pos]
        lead, follow = REFLECTIONS[title]
        first, second = SCENES[i]["topic"].lower(), SCENES[j]["topic"].lower()
        if matched:
            body = f"«{first.capitalize()}», «{second}» гэсэн хоёр өөр нөхцөлд нэг санаа давтагджээ. {lead}"
            if len(parts)==0:
                reflect=follow
        else:
            # Do not treat a semantic neighbour as proof of a psychological trait.
            title = f"{first.capitalize()} ба {second}"
            body = ("Энэ хоёр хариулт утгаараа ойролцоо байж мэднэ. " if score>.18
                    else "Энэ хоёр сонголтыг зэрэгцүүлээд үзээрэй. ")
            if not labels[i] or not labels[j]:
                body += "Өөрийн үгээр бичсэн хэсгээ эргээд уншаарай. Энд нэг л хүсэл хоёр өөр байдлаар илэрсэн үү, эсвэл шалтгаан нь өөр байв уу?"
            elif rows[i].get("reply") == "Өөрийг сонгоно":
                body += "Эхний удаа тэр шинжгүй бол өөрийг сонгоно гэжээ. Дараагийн нөхцөлд ч тэр зүйл шийдвэрт чинь нөлөөлсөн үү?"
            elif labels[i] and labels[j] and labels[i]!=labels[j]:
                body += (f'Эхнийхэд «{labels[i].lower()}», нөгөөд нь «{labels[j].lower()}» гэсэн санаа ажиглагдаж байна. '
                         'Эдгээрийг хоёуланг нь хадгалж чадсан нэг мөч санаанд чинь орж байна уу?')
            else:
                body += follow
        parts.append(dict(title=title,text=body,refs=[i+1,j+1]))
        seen.add(pos)
        used.update((i,j))
        if len(parts)==3:
            break
    return {"engine":"E5","parts":parts,"reflect":reflect}

